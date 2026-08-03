"use client";

import type { CSSProperties, ReactNode } from "react";

interface BlurFadeUpProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function BlurFadeUp({
  children,
  className = "",
  delay = 0,
}: BlurFadeUpProps) {
  const style = { animationDelay: `${delay}ms` } satisfies CSSProperties;

  return (
    <div className={`animate-blur-fade-up ${className}`.trim()} style={style}>
      {children}
    </div>
  );
}
