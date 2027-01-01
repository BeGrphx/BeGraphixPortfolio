import type { ProjectLayoutBlock } from "@/lib/project-layout";
import type { LocalizedValue } from "@/lib/i18n";
import type { MediaType } from "@/lib/media";

export interface SanityGalleryImage {
  asset: { _ref: string };
  alt?: string;
  caption?: string;
  width?: number;
  height?: number;
}

export interface SanityGalleryItem {
  _key: string;
  _type: "image" | "galleryLoopItem";
  asset?: { _ref: string };
  alt?: string;
  caption?: string;
  width?: number;
  height?: number;
  title?: string;
  videoUrl?: string;
  posterUrl?: string;
}

const imageDimensions = `"width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height`;
const r2MediaBase =
  "https://pub-c4b621b3dd8349d5ac89e2e483980c73.r2.dev/media";
const readyVideoRefs = [
  "file-f1e486ce6f40834e407bad21bfc897daa62704d9-mp4",
  "file-d52a39e2288feb91ebea6d416f82b25f2ccd8251-mp4",
  "file-c4ae759c9c9e0a9646c4785fc25a5c1bf451c9fb-mp4",
];

function videoSrc(urlField: string, fileField: string) {
  const ready = readyVideoRefs
    .map((ref) => {
      const hash = ref.slice("file-".length, -"-mp4".length);
      return `${fileField}.asset._ref == "${ref}" => "${r2MediaBase}/${hash}.mp4"`;
    })
    .join(", ");

  return `coalesce(
    select(defined(${urlField}) && !string::startsWith(${urlField}, "https://cdn.sanity.io/") => ${urlField}),
    select(${ready}),
    ${urlField},
    ${fileField}.asset->url
  )`;
}
const optimizedPosterUrl =
  'select(defined(poster.asset->url) => poster.asset->url + "?w=1600&fit=max&auto=format&q=75")';

export interface SanityMediaItem {
  _key: string;
  mediaType: MediaType;
  url?: string;
  videoUrl?: string;
  posterUrl?: string;
  muxPlaybackId?: string;
  title?: string;
  label?: string;
}

export interface SanityVideoItem {
  _key: string;
  title?: string;
  videoUrl?: string;
  posterUrl?: string;
}

export type ProjectType = "showreel" | "professional" | "personal";

export interface SanityProject {
  _id: string;
  title: LocalizedValue | string;
  slug: { current: string };
  projectType?: ProjectType;
  client?: string;
  completedAt?: string;
  duration?: string;
  description?: LocalizedValue | string;
  credits?: LocalizedValue | string;
  tags?: string[];
  dominantColor?: string;
  thumbnail?: SanityGalleryImage;
  hoverPreviewUrl?: string;
  showreelVideoUrl?: string;
  gallery?: SanityGalleryItem[];
  videoGallery?: SanityVideoItem[];
  pdfFile?: { asset: { _ref: string; url?: string } };
  media?: SanityMediaItem[];
  pageBlocks?: ProjectLayoutBlock[];
}

export interface SanityAbout {
  title?: LocalizedValue | string;
  bio?: LocalizedValue | string;
  email?: string;
  socialLinks?: { label: string; url: string }[];
}

export const projectsQuery = `*[_type == "project"] | order(completedAt desc) {
  _id,
  title,
  slug,
  projectType,
  client,
  completedAt,
  duration,
  description,
  tags,
  dominantColor,
  "thumbnail": thumbnail {
    ...,
    ${imageDimensions}
  },
  hoverPreviewUrl,
  "showreelVideoUrl": ${videoSrc("showreelVideoUrl", "showreelVideoFile")}
}`;

export const projectBySlugQuery = `*[_type == "project" && slug.current == $slug][0] {
  _id,
  title,
  slug,
  projectType,
  client,
  completedAt,
  duration,
  description,
  credits,
  tags,
  dominantColor,
  "thumbnail": thumbnail {
    ...,
    ${imageDimensions}
  },
  hoverPreviewUrl,
  "showreelVideoUrl": ${videoSrc("showreelVideoUrl", "showreelVideoFile")},
  "gallery": gallery[] {
    _key,
    _type,
    ...,
    ${imageDimensions},
    title,
    "videoUrl": ${videoSrc("videoUrl", "videoFile")},
    "posterUrl": ${optimizedPosterUrl}
  },
  "videoGallery": videoGallery[] {
    _key,
    title,
    "videoUrl": ${videoSrc("videoUrl", "videoFile")},
    "posterUrl": ${optimizedPosterUrl}
  },
  pdfFile { asset->{ url } },
  "media": media[] {
    _key,
    mediaType,
    title,
    label,
    url,
    muxPlaybackId,
    "videoUrl": ${videoSrc("url", "videoFile")},
    "posterUrl": ${optimizedPosterUrl}
  },
  pageBlocks[] {
    _key,
    _type
  }
}`;

export const aboutQuery = `*[_type == "about"][0] {
  title,
  bio,
  email,
  socialLinks
}`;

export const projectSlugsQuery = `*[_type == "project" && defined(slug.current)] {
  "slug": slug.current
}`;

export interface SiteSettings {
  logoUrl?: string;
  heroBackgroundType?: "video" | "organic" | "none";
  showreelVideoUrl?: string;
  heroVideoBlur?: number;
  heroBottomFade?: number;
}

export const siteSettingsQuery = `*[_type == "siteSettings"] | order(_updatedAt desc)[0] {
  "logoUrl": logo.asset->url,
  heroBackgroundType,
  heroVideoBlur,
  heroBottomFade,
  "showreelVideoUrl": ${videoSrc("showreelVideoUrl", "showreelVideoFile")}
}`;

export type ProjectWithDisplay = SanityProject & { displayTitle: string };
