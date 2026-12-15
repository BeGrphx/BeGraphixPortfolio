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

async function listKeys(
  client: S3Client,
  bucket: string,
  prefix: string,
): Promise<string[]> {
  const keys: string[] = [];
  let continuationToken: string | undefined;
  do {
    const listed = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
        MaxKeys: 1000,
      }),
    );
    for (const item of listed.Contents ?? []) {
      if (item.Key) keys.push(item.Key);
    }
    continuationToken = listed.IsTruncated
      ? listed.NextContinuationToken
      : undefined;
  } while (continuationToken);
  return keys;
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index]);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => run()),
  );
  return results;
}

function parseNdjson(text: string): StoredAnalyticsEvent[] {
  const events: StoredAnalyticsEvent[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    try {
      events.push(JSON.parse(line) as StoredAnalyticsEvent);
    } catch {
      /* skip bad line */
    }
  }
  return events;
}

export async function loadAnalyticsEvents(
  days = 14,
): Promise<StoredAnalyticsEvent[]> {
  const client = createR2Client();
  const bucket = getBucket();
  if (!client || !bucket) return [];

  const now = new Date();
  const prefixes = Array.from({ length: days }, (_, offset) => {
    const date = new Date(now);
    date.setUTCDate(now.getUTCDate() - offset);
    return prefixForDay(dayKey(date));
  });

  const keyGroups = await Promise.all(
    prefixes.map((prefix) => listKeys(client, bucket, prefix)),
  );
  const keys = keyGroups.flat();
  if (!keys.length) return [];

  const batches = await mapPool(keys, 24, (key) =>
    readObjectText(client, bucket, key).then(parseNdjson).catch(() => []),
  );

  return batches.flat();
}

function bump(map: Map<string, number>, key: string, amount = 1) {
  if (!key) return;
  map.set(key, (map.get(key) ?? 0) + amount);
}

function bumpUnique(
  map: Map<string, Set<string>>,
  key: string,
  visitorId: string,
) {
  if (!key || !visitorId) return;
  if (!map.has(key)) map.set(key, new Set());
  map.get(key)!.add(visitorId);
}

function topEntries(map: Map<string, number>, limit = 8) {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, value]) => ({ name, value }));
}

function topUnique(map: Map<string, Set<string>>, limit = 8) {
  return [...map.entries()]
    .map(([name, set]) => ({ name, value: set.size }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

function normalizeReferrer(referrer: string) {
  if (!referrer || referrer === "direct") return "Direct / inconnu";
  const host =
    referrer.replace(/^https?:\/\//, "").split("/")[0]?.toLowerCase() ||
    referrer;
  if (
    host.includes("portfolio-begraphix") ||
    host.includes("localhost") ||
    host.includes("vercel.app")
  ) {
    return "Direct / inconnu";
  }
  return host;
}

export function summarizeAnalytics(events: StoredAnalyticsEvent[]) {
  const visitors = new Set<string>();
  const sessions = new Set<string>();
  const pageViewsByDay = new Map<string, number>();
  const visitorsByDay = new Map<string, Set<string>>();
  const referrers = new Map<string, Set<string>>();
  const pages = new Map<string, number>();
  const countries = new Map<string, Set<string>>();
  const devices = new Map<string, Set<string>>();
  const locales = new Map<string, Set<string>>();
  const eventCounts = new Map<string, number>();
  const videos = new Map<string, number>();
  const filters = new Map<string, number>();
  const sessionReferrerDone = new Set<string>();
  let engagementTotal = 0;
  let engagementSamples = 0;

  for (const event of events) {
    const props = event.props ?? {};
    const day = new Date(event.ts).toISOString().slice(0, 10);
    const visitorId = String(props.visitorId ?? "");
    const sessionId = String(props.sessionId ?? "");
    const path = String(props.path ?? "");
    const utmSource = String(props.utm_source ?? "").trim().toLowerCase();
    const referrer =
      utmSource || normalizeReferrer(String(props.referrer ?? "direct"));
    const device = String(props.device ?? "unknown");
    const locale = String(props.locale ?? "unknown");
    const country = event.country || String(props.country ?? "");
    const uniqueKey = visitorId || sessionId;

    bump(eventCounts, event.name);

    if (event.name === "page_view") {
      if (visitorId) visitors.add(visitorId);
      if (sessionId) sessions.add(sessionId);

      bump(pageViewsByDay, day);
      if (!visitorsByDay.has(day)) visitorsByDay.set(day, new Set());
      if (visitorId) visitorsByDay.get(day)!.add(visitorId);

      // Page list stays as page views; everything else is unique visitors.
      bump(pages, path || "/");
      bumpUnique(devices, device, uniqueKey);
      bumpUnique(locales, locale, uniqueKey);
      if (country) bumpUnique(countries, country, uniqueKey);

      // First touch only: 1 visitor / session counts once for source.
      const referrerGate = sessionId || visitorId;
      if (referrerGate && !sessionReferrerDone.has(referrerGate)) {
        sessionReferrerDone.add(referrerGate);
        bumpUnique(referrers, referrer, uniqueKey);
      }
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
    topReferrers: topUnique(referrers),
    topCountries: topUnique(countries),
    devices: topUnique(devices),
    locales: topUnique(locales),
    topVideos: topEntries(videos),
    topFilters: topEntries(filters),
    topEvents: topEntries(eventCounts, 12),
  };
}
