import type { Locale } from "@/i18n/routing";

const TAG_LABELS: Record<string, Record<Locale, string>> = {
  PUB: { fr: "Pub", en: "Ad", de: "Werbung" },
  TV: { fr: "TV", en: "TV", de: "TV" },
  CLIP: { fr: "Clip", en: "Music video", de: "Musikvideo" },
  VFX: { fr: "VFX", en: "VFX", de: "VFX" },
  PHARMA: { fr: "Pharma", en: "Pharma", de: "Pharma" },
  SHOWREEL: { fr: "Showreel", en: "Showreel", de: "Showreel" },
  "MOTION DESIGN": {
    fr: "Motion Design",
    en: "Motion Design",
    de: "Motion Design",
  },
  "VIDÉO IA": { fr: "Vidéo IA", en: "AI Video", de: "KI-Video" },
  "VIDEO IA": { fr: "Vidéo IA", en: "AI Video", de: "KI-Video" },
};

function normalizeTagKey(tag: string) {
  return tag.trim().replace(/\s+/g, " ");
}

export function getKnownTagLabel(tag: string, locale: Locale): string | null {
  const key = normalizeTagKey(tag).toUpperCase();
  return TAG_LABELS[key]?.[locale] ?? null;
}

export function shouldKeepTagAsIs(tag: string) {
  const normalized = normalizeTagKey(tag);
  if (!normalized) return true;
  if (/^[A-Z0-9]{2,5}$/.test(normalized)) return true;
  return normalized.length <= 3;
}
