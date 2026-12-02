import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export type StoredAnalyticsEvent = {
  name: string;
  props: Record<string, string | number | boolean>;
  ts: number;
  country?: string;
  city?: string;
};

function env(name: string): string {
  return (process.env[name] ?? "").trim().replace(/^["']|["']$/g, "");
}

function createR2Client(forcePathStyle = true) {
  const endpoint = env("R2_ENDPOINT");
  const accessKeyId = env("R2_ACCESS_KEY_ID");
  const secretAccessKey = env("R2_SECRET_ACCESS_KEY");
  if (!endpoint || !accessKeyId || !secretAccessKey) return null;

  return new S3Client({
    region: "auto",
    endpoint,
    forcePathStyle,
    credentials: { accessKeyId, secretAccessKey },
    // R2 rejects the SDK's default CRC32 checksum headers (501 NotImplemented).
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}

function getBucket() {
  return env("R2_BUCKET_NAME");
}

function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function prefixForDay(day: string) {
  return `analytics/events/${day}/`;
}

export function getAnalyticsStorageConfig() {
  return {
    hasEndpoint: Boolean(env("R2_ENDPOINT")),
    hasAccessKey: Boolean(env("R2_ACCESS_KEY_ID")),
    hasSecret: Boolean(env("R2_SECRET_ACCESS_KEY")),
    hasBucket: Boolean(env("R2_BUCKET_NAME")),
  };
}

async function putWithFallback(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<{ ok: boolean; error?: string }> {
  const bucket = getBucket();
  if (!bucket) return { ok: false, error: "missing_env" };

  let lastError = "unknown";
  for (const forcePathStyle of [true, false]) {
    const client = createR2Client(forcePathStyle);
    if (!client) return { ok: false, error: "missing_env" };
    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
        }),
      );
      return { ok: true };
    } catch (error) {
      const err = error as { name?: string; message?: string };
      lastError = `${err.name ?? "Error"}: ${err.message ?? "unknown"}`.slice(
        0,
        180,
      );
    }
  }
  return { ok: false, error: lastError };
}

export async function probeAnalyticsStorage(): Promise<{
  ok: boolean;
  error?: string;
}> {
  return putWithFallback(
    `analytics/health/${Date.now()}.txt`,
    Buffer.from("ok", "utf8"),
    "text/plain",
  );
}

export async function appendAnalyticsEvents(
  events: StoredAnalyticsEvent[],
): Promise<{ ok: boolean; error?: string }> {
  if (!events.length) return { ok: false, error: "missing_env_or_empty" };

  const day = dayKey();
  const key = `${prefixForDay(day)}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.ndjson`;
  const body = Buffer.from(
    events.map((event) => JSON.stringify(event)).join("\n"),
    "utf8",
  );

  return putWithFallback(key, body, "application/x-ndjson");
}

async function readObjectText(
  client: S3Client,
  bucket: string,
  key: string,
): Promise<string> {
  const result = await client.send(
    new GetObjectCommand({ Bucket: bucket, Key: key }),
  );
  return (await result.Body?.transformToString()) ?? "";
}

export async function loadAnalyticsEvents(
  days = 14,
): Promise<StoredAnalyticsEvent[]> {
  const client = createR2Client();
  const bucket = getBucket();
  if (!client || !bucket) return [];

  const events: StoredAnalyticsEvent[] = [];
  const now = new Date();

  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date(now);
    date.setUTCDate(now.getUTCDate() - offset);
    const day = dayKey(date);
    const prefix = prefixForDay(day);

    let continuationToken: string | undefined;
    do {
      const listed = await client.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: prefix,
          ContinuationToken: continuationToken,
          MaxKeys: 200,
        }),
      );

      for (const item of listed.Contents ?? []) {
        if (!item.Key) continue;
        const text = await readObjectText(client, bucket, item.Key);
        for (const line of text.split("\n")) {
          if (!line.trim()) continue;
          try {
            events.push(JSON.parse(line) as StoredAnalyticsEvent);
          } catch {
            /* skip bad line */
          }
        }
      }

      continuationToken = listed.IsTruncated
        ? listed.NextContinuationToken
        : undefined;
    } while (continuationToken);
  }

  return events;
}

function bump(map: Map<string, number>, key: string, amount = 1) {
  if (!key) return;
  map.set(key, (map.get(key) ?? 0) + amount);
}

function topEntries(map: Map<string, number>, limit = 8) {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, value]) => ({ name, value }));
}

export function summarizeAnalytics(events: StoredAnalyticsEvent[]) {
  const visitors = new Set<string>();
  const sessions = new Set<string>();
  const pageViewsByDay = new Map<string, number>();
  const visitorsByDay = new Map<string, Set<string>>();
  const referrers = new Map<string, number>();
  const pages = new Map<string, number>();
  const countries = new Map<string, number>();
  const devices = new Map<string, number>();
  const locales = new Map<string, number>();
  const eventCounts = new Map<string, number>();
  const videos = new Map<string, number>();
  const filters = new Map<string, number>();
  let engagementTotal = 0;
  let engagementSamples = 0;

  for (const event of events) {
    const props = event.props ?? {};
    const day = new Date(event.ts).toISOString().slice(0, 10);
    const visitorId = String(props.visitorId ?? "");
    const sessionId = String(props.sessionId ?? "");
    const path = String(props.path ?? "");
    const referrer = String(props.referrer ?? "direct");
    const device = String(props.device ?? "unknown");
    const locale = String(props.locale ?? "unknown");
    const country = event.country || String(props.country ?? "");

    bump(eventCounts, event.name);
    if (visitorId) visitors.add(visitorId);
    if (sessionId) sessions.add(sessionId);

    if (event.name === "page_view") {
      bump(pageViewsByDay, day);
      if (!visitorsByDay.has(day)) visitorsByDay.set(day, new Set());
      if (visitorId) visitorsByDay.get(day)!.add(visitorId);
      bump(pages, path || "/");
      bump(
        referrers,
        !referrer || referrer === "direct"
          ? "Direct / inconnu"
          : referrer.replace(/^https?:\/\//, "").split("/")[0] || referrer,
      );
      bump(devices, device);
      bump(locales, locale);
      if (country) bump(countries, country);
    }

    if (event.name === "page_leave" && typeof props.engaged_ms === "number") {
      engagementTotal += props.engaged_ms;
      engagementSamples += 1;
    }

    if (event.name === "video_play") {
      bump(videos, String(props.title || props.src || "video"));
    }

    if (event.name === "filter_change") {
      bump(filters, String(props.to || "unknown"));
    }
  }

  const days = [...pageViewsByDay.keys()].sort();
  const series = days.map((day) => ({
    day,
    pageViews: pageViewsByDay.get(day) ?? 0,
    visitors: visitorsByDay.get(day)?.size ?? 0,
  }));

  return {
    totals: {
      events: events.length,
      visitors: visitors.size,
      sessions: sessions.size,
      pageViews: eventCounts.get("page_view") ?? 0,
      avgEngagementSec:
        engagementSamples > 0
          ? Math.round(engagementTotal / engagementSamples / 1000)
          : 0,
      videoPlays: eventCounts.get("video_play") ?? 0,
      projectClicks: eventCounts.get("project_card_click") ?? 0,
    },
    series,
    topPages: topEntries(pages),
    topReferrers: topEntries(referrers),
    topCountries: topEntries(countries),
    devices: topEntries(devices),
    locales: topEntries(locales),
    topVideos: topEntries(videos),
    topFilters: topEntries(filters),
    topEvents: topEntries(eventCounts, 12),
  };
}
