"use client";

import { useEffect, useRef, useState } from "react";

interface VideoBackgroundProps {
  url: string;
  blur: number;
  onError: () => void;
}

export function VideoBackground({ url, blur, onError }: VideoBackgroundProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const onErrorRef = useRef(onError);
  const [allowPlayback, setAllowPlayback] = useState(false);
  onErrorRef.current = onError;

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
    if (!allowPlayback) return;

    const video = ref.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");

    const tryPlay = () => {
      void video.play().catch(() => {
        /* autoplay policy — not a load failure */
      });
    };

    const handleError = () => onErrorRef.current();

    video.addEventListener("canplay", tryPlay);
    video.addEventListener("loadeddata", tryPlay);
    video.addEventListener("error", handleError);

    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      tryPlay();
    } else {
      video.load();
    }

    return () => {
      video.removeEventListener("canplay", tryPlay);
      video.removeEventListener("loadeddata", tryPlay);
      video.removeEventListener("error", handleError);
    };
  }, [allowPlayback, url]);

  const scale = blur > 0 ? 1.02 + blur / 120 : 1;
  const videoBlur = Math.min(blur, 3);

  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <div className="absolute inset-0">
        {allowPlayback && (
          <video
            ref={ref}
            key={url}
            src={url}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="h-full w-full object-cover"
            style={{
              filter: videoBlur > 0 ? `blur(${videoBlur}px)` : undefined,
              transform: `scale(${scale})`,
            }}
          />
        )}
      </div>
      <div className="hero-video-bottom-blur" aria-hidden />
      <div className="cinematic-vignette" aria-hidden />
    </div>
  );
}
