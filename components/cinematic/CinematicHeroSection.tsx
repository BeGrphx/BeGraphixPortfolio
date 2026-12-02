"use client";

import { Calendar, Clapperboard, Sparkles, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { trackEvent } from "@/lib/analytics";
import { BlurFadeUp } from "./BlurFadeUp";

interface CinematicBackdropProps {
  videoUrl?: string;
  type: "video" | "organic" | "none";
}

export function CinematicBackdrop({ videoUrl, type }: CinematicBackdropProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [allowPlayback, setAllowPlayback] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setAllowPlayback(!connection?.saveData && !reducedMotion);
  }, []);

  useEffect(() => {
    setVideoFailed(false);
  }, [videoUrl, type]);

  useEffect(() => {
    if (!allowPlayback || !videoUrl) return;
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    const play = () => void video.play().catch(() => undefined);
    video.addEventListener("canplay", play);
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) play();
    return () => video.removeEventListener("canplay", play);
  }, [allowPlayback, videoUrl]);

  const showVideo =
    type === "video" && Boolean(videoUrl) && allowPlayback && !videoFailed;

  return (
    <div className="fixed inset-0 z-0 bg-black">
      {showVideo ? (
        <video
          ref={ref}
          src={videoUrl}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : type === "organic" ? (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="animate-organic-spin absolute inset-[-45%] opacity-50"
            style={{
              backgroundImage:
                "radial-gradient(circle at 30% 40%, #6366f1 0%, transparent 45%), radial-gradient(circle at 70% 60%, #ec4899 0%, transparent 42%)",
            }}
          />
        </div>
      ) : null}
      <div className="hero-video-bottom-blur" aria-hidden />
      <div className="cinematic-vignette" aria-hidden />
    </div>
  );
}

interface CinematicHeroSectionProps {
  videoUrl?: string;
  heroType: "video" | "organic" | "none";
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  projectCount: number;
  watchProjectsLabel: string;
  learnMoreLabel: string;
  previousLabel: string;
  nextLabel: string;
  projectsCountLabel: string;
}

export function CinematicHeroSection({
  videoUrl,
  heroType,
  eyebrow,
  titleLine1,
  titleLine2,
  subtitle,
  projectCount,
  watchProjectsLabel,
  learnMoreLabel,
  previousLabel,
  nextLabel,
  projectsCountLabel,
}: CinematicHeroSectionProps) {
  const scrollToProjects = () => {
    trackEvent("cta_click", { cta: "watch_projects" });
    document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
  };

  const scrollToTop = () => {
    trackEvent("cta_click", { cta: "previous" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <CinematicBackdrop videoUrl={videoUrl} type={heroType} />
      <section className="relative z-10 flex min-h-svh flex-col px-4 pb-8 pt-[calc(5rem+env(safe-area-inset-top))] sm:px-6 md:px-12 md:pb-16">
        <div className="flex flex-1 flex-col justify-end">
          <div className="flex flex-col items-start gap-8 md:flex-row md:items-end">
            <div className="flex-1 text-left">
              <BlurFadeUp delay={300}>
                <div className="mb-6 flex flex-wrap items-center gap-4 text-xs sm:gap-6 sm:text-sm md:mb-8">
                  <span className="inline-flex items-center gap-2 font-medium text-white">
                    <Sparkles size={16} className="fill-white" />
                    {eyebrow}
                  </span>
                  <span className="inline-flex items-center gap-2 text-white/80">
                    <Clapperboard size={16} />
                    {projectsCountLabel.replace("{count}", String(projectCount))}
                  </span>
                  <span className="inline-flex items-center gap-2 text-white/80">
                    <Calendar size={16} />
                    {new Date().getFullYear()}
                  </span>
                </div>
              </BlurFadeUp>

              <BlurFadeUp delay={400}>
                <h1 className="font-cinematic mb-4 max-w-5xl text-3xl font-normal leading-[1.02] tracking-[-0.04em] text-white sm:text-5xl md:mb-6 md:text-6xl lg:text-7xl">
                  {titleLine1}
                  <br />
                  {titleLine2}
                </h1>
              </BlurFadeUp>

              <BlurFadeUp delay={500}>
                <p className="mb-6 max-w-2xl text-base text-gray-400 sm:text-lg md:mb-12 md:text-xl">
                  {subtitle}
                </p>
              </BlurFadeUp>

              <BlurFadeUp delay={600}>
                <div className="flex flex-wrap gap-3 sm:gap-4">
                  <button
                    type="button"
                    data-track="cta:watch_projects"
                    onClick={scrollToProjects}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-medium text-black transition-colors hover:bg-gray-200 sm:px-8 sm:py-3 sm:text-base"
                  >
                    <Play size={18} className="fill-black" />
                    {watchProjectsLabel}
                  </button>
                  <Link
                    href="/about"
                    data-track="cta:learn_more"
                    onClick={() => trackEvent("cta_click", { cta: "learn_more" })}
                    className="liquid-glass inline-flex items-center rounded-full px-6 py-2.5 text-sm font-medium text-white sm:px-8 sm:py-3 sm:text-base"
                  >
                    {learnMoreLabel}
                  </Link>
                </div>
              </BlurFadeUp>
            </div>

            <BlurFadeUp delay={800}>
              <div className="flex w-full gap-3 md:w-auto md:flex-col md:items-end lg:flex-row">
                <button
                  type="button"
                  onClick={scrollToTop}
                  className="liquid-glass inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-white sm:px-6 sm:py-3"
                >
                  <ChevronLeft size={18} />
                  {previousLabel}
                </button>
                <button
                  type="button"
                  onClick={scrollToProjects}
                  className="liquid-glass inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-white sm:px-6 sm:py-3"
                >
                  {nextLabel}
                  <ChevronRight size={18} />
                </button>
              </div>
            </BlurFadeUp>
          </div>
        </div>
      </section>
    </>
  );
}
