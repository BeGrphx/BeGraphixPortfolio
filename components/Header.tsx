"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useState } from "react";
import { BlurFadeUp } from "@/components/cinematic/BlurFadeUp";
import { Link, usePathname } from "@/i18n/navigation";
import { lockPageScroll, unlockPageScroll } from "@/lib/scroll";
import { useLenis } from "lenis/react";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function Header() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const lenis = useLenis();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    lockPageScroll(lenis);
    return () => unlockPageScroll(lenis);
  }, [menuOpen, lenis]);

  const navLinks = [
    { href: "/", label: t("work"), delay: 100 },
    { href: "/about", label: t("about"), delay: 150 },
  ] as const;

  return (
    <header className="cinematic-header fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)]">
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 md:px-12 md:py-6">
        <BlurFadeUp delay={0}>
          <Link
            href="/"
            className="font-cinematic text-sm font-medium uppercase tracking-[0.25em] text-white transition-opacity hover:opacity-70 md:text-base"
            onClick={() => setMenuOpen(false)}
          >
            Be Graphix
          </Link>
        </BlurFadeUp>

        <div className="hidden items-center gap-3 sm:flex md:gap-5">
          {navLinks.map((link) => (
            <BlurFadeUp key={link.href} delay={link.delay}>
              <Link
                href={link.href}
                className="liquid-glass rounded-full px-4 py-2 text-xs uppercase tracking-[0.2em] text-white/90 transition-colors hover:text-white"
              >
                {link.label}
              </Link>
            </BlurFadeUp>
          ))}
          <BlurFadeUp delay={200}>
            <Suspense fallback={null}>
              <LanguageSwitcher />
            </Suspense>
          </BlurFadeUp>
        </div>

        <div className="flex items-center gap-2 sm:hidden">
          <BlurFadeUp delay={200}>
            <Suspense fallback={null}>
              <LanguageSwitcher compact />
            </Suspense>
          </BlurFadeUp>
          <BlurFadeUp delay={350}>
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              onClick={() => setMenuOpen((open) => !open)}
              className="liquid-glass flex h-10 w-10 items-center justify-center rounded-full text-white transition-transform duration-500 ease-out"
            >
              <span
                className={`transition-all duration-500 ease-out ${
                  menuOpen
                    ? "scale-100 rotate-180 opacity-100"
                    : "scale-100 rotate-0 opacity-100"
                }`}
              >
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </span>
            </button>
          </BlurFadeUp>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-nav"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="cinematic-mobile-menu absolute inset-x-0 top-full sm:hidden"
          >
            <div className="mx-auto flex max-w-7xl flex-col px-4 py-3">
              {navLinks.map((link, index) => (
                <motion.div
                  key={link.href}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05, duration: 0.35 }}
                >
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-12 items-center rounded-lg px-3 text-sm uppercase tracking-[0.22em] text-white transition-colors hover:bg-gray-800/50"
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
