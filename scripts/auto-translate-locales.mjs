/**
 * Persist EN/DE translations into Sanity for all projects + about.
 *
 * Usage:
 *   SANITY_API_WRITE_TOKEN=... node scripts/auto-translate-locales.mjs
 *
 * Optional: DEEPL_AUTH_KEY in .env.local (otherwise MyMemory).
 */
import nextEnv from "@next/env";
import { createClient } from "next-sanity";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production";
const apiVersion =
  process.env.NEXT_PUBLIC_SANITY_API_VERSION ?? "2024-01-01";
const token = process.env.SANITY_API_WRITE_TOKEN;
const dryRun = process.env.TRANSLATE_DRY_RUN === "1";

if (!projectId) throw new Error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID");
if (!token && !dryRun) {
  throw new Error(
    "Missing SANITY_API_WRITE_TOKEN (add it to .env.local — same token as GitHub Actions).",
  );
}

const sanity = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  token,
});

const MYMEMORY_MAX = 450;

function chunkText(text, maxLen = MYMEMORY_MAX) {
  if (text.length <= maxLen) return [text];
  const chunks = [];
  let rest = text;
  while (rest.length > 0) {
    if (rest.length <= maxLen) {
      chunks.push(rest);
      break;
    }
    let splitAt = rest.lastIndexOf(" ", maxLen);
    if (splitAt < maxLen * 0.5) splitAt = maxLen;
    chunks.push(rest.slice(0, splitAt).trim());
    rest = rest.slice(splitAt).trim();
  }
  return chunks.filter(Boolean);
}

function isBadTranslation(result, original) {
  const trimmed = result.trim();
  const upper = trimmed.toUpperCase();
  return (
    !trimmed ||
    /^[.,;:!?…]+$/.test(trimmed) ||
    upper.includes("QUERY LENGTH LIMIT") ||
    upper.includes("MAX ALLOWED QUERY") ||
    result === original
  );
}

async function translateDeepL(text, target) {
  const key = process.env.DEEPL_AUTH_KEY;
  if (!key) throw new Error("No DeepL key");
  const targetLang = target === "en" ? "EN" : "DE";
  const res = await fetch("https://api-free.deepl.com/v2/translate", {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: [text],
      source_lang: "FR",
      target_lang: targetLang,
    }),
  });
  if (!res.ok) throw new Error(`DeepL ${res.status}`);
  const data = await res.json();
  return data.translations?.[0]?.text ?? text;
}

async function translateMyMemory(text, target) {
  const parts = [];
  for (const chunk of chunkText(text)) {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=fr|${target}`,
    );
    if (!res.ok) {
      parts.push(chunk);
      continue;
    }
    const data = await res.json();
    const translated = data.responseData?.translatedText ?? chunk;
    parts.push(isBadTranslation(translated, chunk) ? chunk : translated);
    await new Promise((r) => setTimeout(r, 250));
  }
  return parts.join(" ");
}

async function translateText(text, target) {
  if (!text?.trim()) return text;
  try {
    const deepL = await translateDeepL(text, target);
    if (!isBadTranslation(deepL, text)) return deepL;
  } catch {
    /* fallback */
  }
  const fallback = await translateMyMemory(text, target);
  return isBadTranslation(fallback, text) ? text : fallback;
}

async function fillLocalized(value) {
  if (!value?.fr?.trim()) return null;
  const next = { ...value };
  let changed = false;
  for (const target of ["en", "de"]) {
    if (next[target]?.trim()) continue;
    next[target] = await translateText(value.fr, target);
    changed = true;
  }
  return changed ? next : null;
}

const docs = await sanity.fetch(`*[_type in ["project", "about"]]{
  _id,
  _type,
  title,
  description,
  credits,
  bio
}`);

console.log(`Found ${docs.length} documents`);

let updated = 0;
for (const doc of docs) {
  const patch = {};
  const fields =
    doc._type === "project"
      ? ["title", "description", "credits"]
      : ["title", "bio"];

  for (const field of fields) {
    const filled = await fillLocalized(doc[field]);
    if (filled) patch[field] = filled;
  }

  const keys = Object.keys(patch);
  if (!keys.length) {
    console.log(`- skip ${doc._type} ${doc._id}`);
    continue;
  }

  console.log(`- update ${doc._type} ${doc._id} [${keys.join(", ")}]`);
  if (!dryRun) {
    await sanity.patch(doc._id).set(patch).commit({ autoGenerateArrayKeys: true });
  }
  updated += 1;
}

console.log(
  dryRun
    ? `DRY RUN done — would update ${updated} docs`
    : `Done — updated ${updated} docs`,
);
