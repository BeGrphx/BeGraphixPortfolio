import { NextResponse, type NextRequest } from "next/server";

type IncomingEvent = {
  name?: string;
  props?: Record<string, unknown>;
  ts?: number;
};

/**
 * Receives batched first-party analytics events.
 * Currently logs a compact summary server-side for debugging / future warehouse.
 * Never stores PII — client already sanitizes props.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    events?: IncomingEvent[];
  } | null;

  const events = Array.isArray(body?.events) ? body!.events.slice(0, 50) : [];
  if (!events.length) {
    return NextResponse.json({ ok: false, reason: "empty" }, { status: 400 });
  }

  if (process.env.ANALYTICS_DEBUG === "1") {
    const summary = events.map((event) => event.name).join(", ");
    console.info(`[analytics] ${events.length} events: ${summary}`);
  }

  // Hook point for future sinks (ClickHouse, BigQuery, PostHog ingest, etc.)
  // Keep response tiny and cache-free.
  return NextResponse.json(
    { ok: true, received: events.length },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
