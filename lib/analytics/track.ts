"use client";

import { track as vercelTrack } from "@vercel/analytics";
import type { AnalyticsEventName, AnalyticsProps } from "./types";

const MAX_QUEUE = 40;
const FLUSH_INTERVAL_MS = 4000;

type QueuedEvent = {
  name: AnalyticsEventName;
  props: AnalyticsProps;
  ts: number;
};

let queue: QueuedEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let baseContext: AnalyticsProps = {};

export function setAnalyticsContext(context: AnalyticsProps) {
  baseContext = { ...baseContext, ...context };
}

export function getAnalyticsContext(): AnalyticsProps {
  return { ...baseContext };
}

function isEnabled(): boolean {
  if (typeof window === "undefined") return false;
  if (process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "false") return false;
  // First-party kit stays on even if browser DNT is set (opt-out via env only).
  return true;
}

function sanitize(props: AnalyticsProps): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null) continue;
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      clean[key] = typeof value === "string" ? value.slice(0, 200) : value;
    }
  }
  return clean;
}

async function postBatch(events: QueuedEvent[]) {
  if (!events.length) return;
  try {
    await fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        events: events.map((event) => ({
          name: event.name,
          props: event.props,
          ts: event.ts,
        })),
      }),
      keepalive: true,
    });
  } catch {
    /* swallow — analytics must never break UX */
  }
}

function flushQueue() {
  if (!queue.length) return;
  const batch = queue.splice(0, queue.length);
  void postBatch(batch);
}

function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushQueue();
  }, FLUSH_INTERVAL_MS);
}

/**
 * Primary track API for the Be Graphix analytics kit.
 * Sends to Vercel Analytics immediately and buffers a richer batch for /api/analytics.
 */
export function trackEvent(
  name: AnalyticsEventName,
  props: AnalyticsProps = {},
) {
  if (!isEnabled()) return;

  const merged = sanitize({
    ...baseContext,
    ...props,
  });

  try {
    vercelTrack(name, merged);
  } catch {
    /* ignore */
  }

  queue.push({ name, props: merged, ts: Date.now() });
  // Persist navigation immediately so short visits still count in Insights.
  if (name === "page_view" || queue.length >= MAX_QUEUE) {
    flushQueue();
  } else {
    scheduleFlush();
  }
}

export function flushAnalytics() {
  flushQueue();
}

export function trackOnce(
  key: string,
  name: AnalyticsEventName,
  props: AnalyticsProps = {},
) {
  try {
    const storageKey = `bgx_once_${key}`;
    if (sessionStorage.getItem(storageKey)) return;
    sessionStorage.setItem(storageKey, "1");
  } catch {
    /* continue */
  }
  trackEvent(name, props);
}
