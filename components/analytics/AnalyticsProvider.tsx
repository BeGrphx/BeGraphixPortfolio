"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import {
  getDeviceClass,
  getSessionId,
  getViewportLabel,
  getVisitorId,
  markAndDetectReturnVisitor,
} from "@/lib/analytics/ids";
import {
  flushAnalytics,
  setAnalyticsContext,
  trackEvent,
  trackOnce,
} from "@/lib/analytics/track";

const SCROLL_MARKS = [25, 50, 75, 90, 100] as const;
const HEARTBEAT_MS = 15_000;

function getUtmProps(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const keys = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
  ] as const;
  const out: Record<string, string> = {};
  for (const key of keys) {
    const value = params.get(key);
    if (value) out[key] = value;
  }
  return out;
}

function getScrollPercent(): number {
  const doc = document.documentElement;
  const scrollable = doc.scrollHeight - window.innerHeight;
  if (scrollable <= 0) return 100;
  return Math.min(100, Math.round((window.scrollY / scrollable) * 100));
}

function closestTrackLabel(target: EventTarget | null): {
  label: string;
  href?: string;
  tag: string;
} {
  const element =
    target instanceof Element
      ? target.closest<HTMLElement>(
          "a,button,[data-track],[role='button'],[role='tab']",
        )
      : null;

  if (!element) {
    return { label: "unknown", tag: "unknown" };
  }

  const label =
    element.getAttribute("data-track") ||
    element.getAttribute("aria-label") ||
    element.textContent?.trim().slice(0, 80) ||
    element.tagName.toLowerCase();

  const href =
    element instanceof HTMLAnchorElement
      ? element.href
      : element.getAttribute("href") || undefined;

  return { label, href, tag: element.tagName.toLowerCase() };
}

export function AnalyticsProvider() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locale = useLocale();
  const pageStartedAt = useRef(Date.now());
  const engagedMs = useRef(0);
  const lastTick = useRef(Date.now());
  const visible = useRef(true);
  const seenScroll = useRef(new Set<number>());
  const clickTimes = useRef<number[]>([]);
  const lastClickTarget = useRef<string>("");

  useEffect(() => {
    const visitorId = getVisitorId();
    const sessionId = getSessionId();
    const isReturnVisitor = markAndDetectReturnVisitor();

    setAnalyticsContext({
      visitorId,
      sessionId,
      locale,
      device: getDeviceClass(),
      viewport: getViewportLabel(),
      isReturnVisitor,
    });

    trackOnce(`session_${sessionId}`, "session_start", {
      referrer: document.referrer || "direct",
      ...getUtmProps(),
    });

    if (isReturnVisitor) {
      trackOnce(`return_${sessionId}`, "return_visitor");
    }
  }, [locale]);

  useEffect(() => {
    pageStartedAt.current = Date.now();
    engagedMs.current = 0;
    lastTick.current = Date.now();
    seenScroll.current = new Set();

    const path = `${pathname}${searchParams?.toString() ? `?${searchParams}` : ""}`;
    setAnalyticsContext({
      path,
      locale,
      device: getDeviceClass(),
      viewport: getViewportLabel(),
    });

    trackEvent("page_view", {
      path,
      locale,
      referrer: document.referrer || "direct",
      title: document.title,
      ...getUtmProps(),
    });

    const onVisibility = () => {
      const now = Date.now();
      if (document.visibilityState === "hidden") {
        if (visible.current) {
          engagedMs.current += now - lastTick.current;
          visible.current = false;
          trackEvent("visibility_hidden", {
            engaged_ms: engagedMs.current,
          });
          flushAnalytics();
        }
      } else {
        visible.current = true;
        lastTick.current = now;
        trackEvent("visibility_visible");
      }
    };

    const onScroll = () => {
      const percent = getScrollPercent();
      for (const mark of SCROLL_MARKS) {
        if (percent >= mark && !seenScroll.current.has(mark)) {
          seenScroll.current.add(mark);
          trackEvent("scroll_depth", { percent: mark, path });
        }
      }
    };

    const onClick = (event: MouseEvent) => {
      const info = closestTrackLabel(event.target);
      const now = Date.now();
      clickTimes.current = clickTimes.current
        .filter((time) => now - time < 1000)
        .concat(now);

      if (
        clickTimes.current.length >= 3 &&
        lastClickTarget.current === info.label
      ) {
        trackEvent("rage_click", { label: info.label, path });
        clickTimes.current = [];
      }
      lastClickTarget.current = info.label;

      if (info.label === "unknown") return;

      const isOutbound =
        Boolean(info.href) &&
        info.href!.startsWith("http") &&
        !info.href!.includes(window.location.host);

      trackEvent(isOutbound ? "outbound_click" : "click", {
        label: info.label,
        tag: info.tag,
        href: info.href ?? "",
        path,
      });
    };

    const onCopy = () => {
      const selection = window.getSelection()?.toString().slice(0, 40) ?? "";
      trackEvent("copy", {
        length: selection.length,
        path,
      });
    };

    const onError = (event: ErrorEvent) => {
      trackEvent("error", {
        message: event.message?.slice(0, 120) ?? "unknown",
        path,
      });
    };

    const heartbeat = window.setInterval(() => {
      if (!visible.current) return;
      const now = Date.now();
      engagedMs.current += now - lastTick.current;
      lastTick.current = now;
      trackEvent("engagement_heartbeat", {
        engaged_ms: engagedMs.current,
        path,
        scroll: getScrollPercent(),
      });
    }, HEARTBEAT_MS);

    const onLeave = () => {
      const now = Date.now();
      if (visible.current) {
        engagedMs.current += now - lastTick.current;
      }
      trackEvent("page_leave", {
        engaged_ms: engagedMs.current,
        total_ms: now - pageStartedAt.current,
        scroll: getScrollPercent(),
        path,
      });
      flushAnalytics();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("click", onClick, true);
    document.addEventListener("copy", onCopy);
    window.addEventListener("error", onError);
    window.addEventListener("pagehide", onLeave);

    onScroll();

    return () => {
      onLeave();
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("click", onClick, true);
      document.removeEventListener("copy", onCopy);
      window.removeEventListener("error", onError);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [pathname, searchParams, locale]);

  return null;
}
