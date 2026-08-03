"use client";

import type { ReactNode } from "react";
import { BlurFadeUp } from "@/components/cinematic/BlurFadeUp";

interface HomeHeroContentProps {
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
}

export function HomeHeroContent({
  eyebrow,
  titleLine1,
  titleLine2,
  subtitle,
}: HomeHeroContentProps) {
  return (
    <div className="max-w-4xl">
      <BlurFadeUp delay={100}>
        <p className="mb-4 text-[11px] uppercase tracking-[0.22em] text-white/75 sm:mb-5 sm:text-sm sm:tracking-[0.35em] md:mb-6">
          {eyebrow}
        </p>
      </BlurFadeUp>
      <BlurFadeUp delay={400}>
        <h1 className="font-cinematic text-[clamp(2.125rem,9vw,5.25rem)] font-normal leading-[1.04] tracking-[-0.04em] text-white">
          {titleLine1}
          <br />
          <span className="text-white">{titleLine2}</span>
        </h1>
      </BlurFadeUp>
      <BlurFadeUp delay={500}>
        <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-gray-400 sm:mt-7 sm:text-base md:mt-9 md:text-lg md:leading-relaxed">
          {subtitle}
        </p>
      </BlurFadeUp>
    </div>
  );
}
