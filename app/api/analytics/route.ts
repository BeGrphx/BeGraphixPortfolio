import { NextResponse, type NextRequest } from "next/server";
import {
  appendAnalyticsEvents,
  type StoredAnalyticsEvent,
} from "@/lib/analytics/store";

type IncomingEvent = {
  name?: string;
  props?: Record<string, unknown>;
  ts?: number;
};

function asPrimitiveProps(
  props: Record<string, unknown> | undefined,
): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  if (!props) return clean;
  for (const [key, value] of Object.entries(props)) {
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

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    events?: IncomingEvent[];
  } | null;

  const incoming = Array.isArray(body?.events) ? body!.events.slice(0, 50) : [];
  if (!incoming.length) {
    return NextResponse.json({ ok: false, reason: "empty" }, { status: 400 });
  }

  const country =
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    undefined;
  const city = request.headers.get("x-vercel-ip-city") || undefined;

  const events: StoredAnalyticsEvent[] = incoming
    .filter((event) => typeof event.name === "string" && event.name.length > 0)
    .map((event) => ({
      name: event.name as string,
      props: asPrimitiveProps(event.props),
      ts: typeof event.ts === "number" ? event.ts : Date.now(),
      country: country || undefined,
      city: city || undefined,
    }));

  const result = await appendAnalyticsEvents(events);

  if (process.env.ANALYTICS_DEBUG === "1" || !result.ok) {
    console.info(
      `[analytics] received=${events.length} stored=${result.ok} error=${result.error ?? "none"} country=${country ?? "?"}`,
    );
  }

  return NextResponse.json(
    {
      ok: true,
      received: events.length,
      stored: result.ok,
      error: result.error ?? null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
