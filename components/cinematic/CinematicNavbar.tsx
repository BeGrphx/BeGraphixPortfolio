"use client";

import { Menu, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useState } from "react";
import { BlurFadeUp } from "@/components/cinematic/BlurFadeUp";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { lockPageScroll, unlockPageScroll } from "@/lib/scroll";
import { useLenis } from "lenis/react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export function CinematicNavbar() {
  const t = useTranslations("nav");
  const tHome = useTranslations("home");
  const pathname = usePathname();
  const router = useRouter();
  const lenis = useLenis();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    lockPageScroll(lenis);
    return () => unlockPageScroll(lenis);
  }, [menuOpen, lenis]);

  const navLinks = [
    { href: "/#projects", label: t("work"), delay: 100 },
    { href: "/about", label: t("about"), delay: 150 },
  ] as const;

  const goToProjects = () => {
    setMenuOpen(false);
    if (pathname === "/") {
      document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    router.push("/#projects");
  };

  return (
    <header className="cinematic-header fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)]">
      <nav className="relative mx-auto flex max-w-[100rem] items-center justify-between px-4 py-4 sm:px-6 md:px-12 md:py-6">
        <BlurFadeUp delay={0}>
          <Link
            href="/"
            className="font-cinematic block h-8 text-sm font-medium uppercase tracking-[0.25em] text-white md:h-10 md:text-base"
          >
            Be Graphix
          </Link>
        </BlurFadeUp>

        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-2 lg:flex">
          {navLinks.map((link) => (
            <BlurFadeUp key={link.href} delay={link.delay}>
              {link.href === "/#projects" ? (
                <button
                  type="button"
                  onClick={goToProjects}
                  className="rounded-full px-3 py-2 text-sm text-white/85 transition-colors hover:text-white"
                >
                  {link.label}
                </button>
              ) : (
                <Link
                  href={link.href}
                  className="rounded-full px-3 py-2 text-sm text-white/85 transition-colors hover:text-white"
                >
                  {link.label}
                </Link>
              )}
            </BlurFadeUp>
          ))}
        </div>

        <div className="hidden items-center gap-3 sm:flex">
          <BlurFadeUp delay={350}>
            <button
              type="button"
              onClick={goToProjects}
              className="liquid-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-white md:px-6"
            >
              <Search size={18} />
              {tHome("watchProjects")}
            </button>
          </BlurFadeUp>
          <BlurFadeUp delay={400}>
            <Suspense fallback={null}>
              <LanguageSwitcher />
            </Suspense>
          </BlurFadeUp>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <BlurFadeUp delay={350}>
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="cinematic-mobile-nav"
              aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              onClick={() => setMenuOpen((open) => !open)}
              className="liquid-glass flex h-10 w-10 items-center justify-center rounded-full text-white"
            >
              <span
                className={`transition-all duration-500 ease-out ${
                  menuOpen ? "rotate-180 scale-100 opacity-100" : "rotate-0 scale-100 opacity-100"
                }`}
              >
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </span>
            </button>
          </BlurFadeUp>
        </div>
      </nav>

      <div
        id="cinematic-mobile-nav"
        className={`cinematic-mobile-menu absolute inset-x-0 top-[calc(100%+0.25rem)] lg:hidden ${
          menuOpen
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-4 opacity-0"
        } transition-all duration-500 ease-out`}
      >
        <div className="mx-auto flex max-w-[100rem] flex-col px-4 py-3">
          {navLinks.map((link, index) => (
            <div
              key={link.href}
              className="transition-all duration-500 ease-out"
              style={{
                transitionDelay: menuOpen ? `${index * 50}ms` : "0ms",
                transform: menuOpen ? "translateX(0)" : "translateX(-12px)",
                opacity: menuOpen ? 1 : 0,
              }}
            >
              {link.href === "/#projects" ? (
                <button
                  type="button"
                  onClick={goToProjects}
                  className="flex min-h-12 w-full items-center rounded-lg px-3 text-sm uppercase tracking-[0.22em] text-white hover:bg-gray-800/50"
                >
                  {link.label}
                </button>
              ) : (
                <Link
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-12 items-center rounded-lg px-3 text-sm uppercase tracking-[0.22em] text-white hover:bg-gray-800/50"
                >
                  {link.label}
                </Link>
              )}
            </div>
          ))}
          <div className="mt-3 border-t border-gray-800 pt-3 sm:hidden">
            <button
              type="button"
              onClick={goToProjects}
              className="liquid-glass mb-2 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm text-white"
            >
              <Search size={18} />
              {tHome("watchProjects")}
            </button>
            <Suspense fallback={null}>
              <LanguageSwitcher compact />
            </Suspense>
          </div>
        </div>
      </div>
    </header>
  );
}
