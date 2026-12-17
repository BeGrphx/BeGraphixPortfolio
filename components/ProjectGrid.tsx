"use client";

import dynamic from "next/dynamic";
import { useLenis } from "lenis/react";
import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import type { ProjectWithDisplay } from "@/lib/sanity/queries";
import { getScrollY, restoreScrollPosition } from "@/lib/scroll";
import { ProjectFilter, type FilterValue } from "./ProjectFilter";
import { ShowreelList } from "./ShowreelList";

const FilteredProjectGrid = dynamic(() =>
  import("./FilteredProjectGrid").then((mod) => mod.FilteredProjectGrid),
);

interface ProjectGridProps {
  projects: ProjectWithDisplay[];
  locale: Locale;
}

function ProjectFilterFromUrl({
  hasShowreels,
  onFilter,
}: {
  hasShowreels: boolean;
  onFilter: (value: FilterValue) => void;
}) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("filter");
  const value: FilterValue | null =
    raw === "personal" || raw === "professional"
      ? raw
      : raw === "showreel" && hasShowreels
        ? "showreel"
        : null;

  useEffect(() => {
    if (value) onFilter(value);
  }, [onFilter, value]);

  return null;
}

export function ProjectGrid({ projects, locale }: ProjectGridProps) {
  const t = useTranslations("home");
  const pathname = usePathname();
  const router = useRouter();
  const lenis = useLenis();

  const showreelProjects = projects.filter((p) => p.projectType === "showreel");
  const gridProjects = projects.filter((p) => p.projectType !== "showreel");
  const hasShowreels = showreelProjects.length > 0;

  const defaultFilter: FilterValue = hasShowreels ? "showreel" : "professional";

  const [filter, setFilter] = useState<FilterValue>(defaultFilter);

  const contentRef = useRef<HTMLDivElement>(null);
  const pendingScrollRef = useRef<number | null>(null);
  const [contentMinHeight, setContentMinHeight] = useState<number | undefined>();

  const handleFilterChange = useCallback(
    (value: FilterValue) => {
      if (value === filter) return;

      const container = contentRef.current;
      if (container) {
        setContentMinHeight(container.offsetHeight);
      }

      pendingScrollRef.current = getScrollY(lenis);
      setFilter(value);

      const params = new URLSearchParams();
      params.set("filter", value);
      router.replace(`${pathname}?${params.toString()}#projects`, { scroll: false });
    },
    [filter, lenis, pathname, router],
  );

  useLayoutEffect(() => {
    if (pendingScrollRef.current === null) return;

    const targetY = pendingScrollRef.current;
    pendingScrollRef.current = null;

    restoreScrollPosition(lenis, targetY);

    const frame = requestAnimationFrame(() => {
      setContentMinHeight(undefined);
      restoreScrollPosition(lenis, targetY);
    });

    return () => cancelAnimationFrame(frame);
  }, [filter, lenis]);

  const counts = {
    showreel: showreelProjects.length,
    professional: gridProjects.filter(
      (p) => (p.projectType ?? "professional") === "professional",
    ).length,
    personal: gridProjects.filter((p) => p.projectType === "personal").length,
  };

  if (projects.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-white/20 px-8 py-16 text-center">
        <p className="text-white/70">{t("noProjects")}</p>
        <p className="mt-2 text-sm text-white/50">
          {t("addViaStudio")}{" "}
          <a href="/studio" className="underline hover:text-white/80">
            Sanity Studio
          </a>
        </p>
      </div>
    );
  }

  return (
    <>
      <Suspense fallback={null}>
        <ProjectFilterFromUrl
          hasShowreels={hasShowreels}
          onFilter={setFilter}
        />
      </Suspense>
      <div className="mb-10 flex w-full justify-center sm:mb-14 md:mb-20">
        <ProjectFilter
          value={filter}
          onChange={handleFilterChange}
          counts={counts}
          hasShowreel={hasShowreels}
        />
      </div>
      <div
        ref={contentRef}
        className="[overflow-anchor:none]"
        style={contentMinHeight ? { minHeight: contentMinHeight } : undefined}
      >
        {filter === "showreel" ? (
          <ShowreelList projects={showreelProjects} />
        ) : (
          <FilteredProjectGrid
            projects={gridProjects}
            filter={filter}
            locale={locale}
          />
        )}
      </div>
    </>
  );
}
