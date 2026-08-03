"use client";

import { useTranslations } from "next-intl";

export function Footer() {
  const t = useTranslations("footer");
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 bg-black px-4 py-8 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:px-6 md:px-12 md:py-10">
      <div className="mx-auto max-w-7xl text-center md:text-left">
        <p className="text-xs text-muted">
          © {year} BeGraphix — {t("rights")}
        </p>
      </div>
    </footer>
  );
}
