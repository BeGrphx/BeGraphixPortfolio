import { NextResponse, type NextRequest } from "next/server";
import {
  loadAnalyticsEvents,
  summarizeAnalytics,
} from "@/lib/analytics/store";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

type CachedSummary = {
  at: number;
  body: Record<string, unknown>;
};

const summaryCache = new Map<number, CachedSummary>();
const SUMMARY_TTL_MS = 60_000;

function isAuthorized(request: NextRequest): boolean {
  const password =
    process.env.STUDIO_ACCESS_PASSWORD ??
    process.env.STUDIO_BASIC_AUTH_PASSWORD;
  if (!password) {
    return process.env.NODE_ENV === "development";
  }

  const user =
    process.env.STUDIO_ACCESS_USER ??
    process.env.STUDIO_BASIC_AUTH_USER ??
    "begraphix";
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Basic ")) return false;

  try {
    const decoded = atob(authorization.slice(6));
    const separatorIndex = decoded.indexOf(":");
    if (separatorIndex < 0) return false;
    return (
      decoded.slice(0, separatorIndex) === user &&
      decoded.slice(separatorIndex + 1) === password
    );
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const daysParam = Number(request.nextUrl.searchParams.get("days") ?? "14");
  const days = Number.isFinite(daysParam)
    ? Math.min(30, Math.max(1, daysParam))
    : 14;

  const cached = summaryCache.get(days);
  if (cached && Date.now() - cached.at < SUMMARY_TTL_MS) {
    return NextResponse.json(cached.body, {
      headers: { "Cache-Control": "private, max-age=30" },
    });
  }

  const events = await loadAnalyticsEvents(days).catch((error) => {
    console.error("[analytics] load failed", error);
    return [];
  });

  const summary = summarizeAnalytics(events);
  const body = {
    ok: true,
    days,
    generatedAt: new Date().toISOString(),
    ...summary,
  };
  summaryCache.set(days, { at: Date.now(), body });

  return NextResponse.json(body, {
    headers: { "Cache-Control": "private, max-age=30" },
  });
}
