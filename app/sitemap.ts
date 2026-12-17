import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { client } from "@/lib/sanity/client";
import { projectSlugsQuery } from "@/lib/sanity/queries";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.portfolio-begraphix.com"
).replace(/\/+$/, "");

function languages(path: string): Record<string, string> {
  const suffix = path ? `/${path}` : "";
  return {
    ...Object.fromEntries(
      routing.locales.map((locale) => [
        locale,
        `${siteUrl}/${locale}${suffix}`,
      ]),
    ),
    "x-default": `${siteUrl}/fr${suffix}`,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let slugs: { slug: string }[] = [];
  try {
    slugs = await client.fetch(projectSlugsQuery);
  } catch {
    slugs = [];
  }

  const paths = ["", "about", ...slugs.map(({ slug }) => `project/${slug}`)];

  return paths.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: `${siteUrl}/${locale}${path ? `/${path}` : ""}`,
      lastModified: new Date(),
      alternates: { languages: languages(path) },
    })),
  );
}
