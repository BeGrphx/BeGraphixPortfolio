import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CinematicHeroSection } from "@/components/cinematic/CinematicHeroSection";
import { CinematicProjectsSection } from "@/components/cinematic/CinematicProjectsSection";
import { HomeScrollToProjects } from "@/components/HomeScrollToProjects";
import type { Locale } from "@/i18n/routing";
import { localizeProjects } from "@/lib/localize-project";
import { client } from "@/lib/sanity/client";
import { projectsQuery, type SanityProject } from "@/lib/sanity/queries";
import {
  getSiteSettings,
  resolveShowreelUrl,
} from "@/lib/site-settings";
import { siteTitle } from "@/lib/metadata";

export const revalidate = 30;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const pageTitle = `${t("titleLine1")} ${t("titleLine2")}`;

  return {
    title: siteTitle,
    description: t("subtitle"),
    openGraph: {
      title: `BeGraphix — ${pageTitle}`,
      description: t("subtitle"),
      type: "website",
    },
  };
}

async function getProjects(): Promise<SanityProject[]> {
  try {
    return await client.fetch(
      projectsQuery,
      {},
      { next: { revalidate: 30 } },
    );
  } catch {
    return [];
  }
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  const [projectsRaw, settings] = await Promise.all([
    getProjects(),
    getSiteSettings(),
  ]);
  const projects = await localizeProjects(projectsRaw, locale);

  const videoUrl = resolveShowreelUrl(settings);
  const rawType = settings?.heroBackgroundType as string | undefined;
  const heroType =
    rawType === "webgl"
      ? "organic"
      : (rawType as "video" | "organic" | "none" | undefined) ??
        (videoUrl ? "video" : "none");

  return (
    <div className="relative bg-black text-white">
      <CinematicHeroSection
        videoUrl={videoUrl}
        heroType={heroType}
        eyebrow={t("eyebrow")}
        titleLine1={t("titleLine1")}
        titleLine2={t("titleLine2")}
        subtitle={t("subtitle")}
        projectCount={projects.length}
        watchProjectsLabel={t("watchProjects")}
        learnMoreLabel={t("learnMore")}
        previousLabel={t("previous")}
        nextLabel={t("next")}
        projectsCountLabel={t("projectsCount")}
      />

      <Suspense fallback={null}>
        <HomeScrollToProjects />
      </Suspense>

      <Suspense fallback={null}>
        <CinematicProjectsSection projects={projects} locale={locale} />
      </Suspense>
    </div>
  );
}
