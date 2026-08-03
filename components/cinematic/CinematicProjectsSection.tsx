"use client";

import { useTranslations } from "next-intl";
import { BlurFadeUp } from "./BlurFadeUp";
import { ProjectGrid } from "../ProjectGrid";
import type { Locale } from "@/i18n/routing";
import type { ProjectWithDisplay } from "@/lib/sanity/queries";

interface CinematicProjectsSectionProps {
  projects: ProjectWithDisplay[];
  locale: Locale;
}

export function CinematicProjectsSection({
  projects,
  locale,
}: CinematicProjectsSectionProps) {
  const t = useTranslations("nav");

  return (
    <section
      id="projects"
      className="relative z-10 scroll-mt-[calc(5.5rem+env(safe-area-inset-top))] bg-black px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-16 sm:px-6 md:px-12 md:pb-24 md:pt-24"
    >
      <div className="mx-auto max-w-7xl">
        <BlurFadeUp delay={100}>
          <div className="mb-10 flex items-end justify-between gap-4 md:mb-14">
            <h2 className="font-cinematic text-2xl font-normal tracking-[-0.03em] text-white md:text-4xl">
              {t("work")}
            </h2>
            <div className="hidden h-px flex-1 bg-gradient-to-r from-white/20 to-transparent md:block" />
          </div>
        </BlurFadeUp>
        <ProjectGrid projects={projects} locale={locale} />
      </div>
    </section>
  );
}
