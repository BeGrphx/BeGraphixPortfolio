import type { Metadata } from "next";
import { routing, type Locale } from "@/i18n/routing";

export const SITE_TITLE = "Be Graphix";

export const siteTitle: Metadata["title"] = {
  default: SITE_TITLE,
  template: `%s — ${SITE_TITLE}`,
};

export function localeAlternates(
  locale: Locale,
  path = "",
): NonNullable<Metadata["alternates"]> {
  const suffix = path ? (path.startsWith("/") ? path : `/${path}`) : "";
  const languages = Object.fromEntries(
    routing.locales.map((code) => [code, `/${code}${suffix}`]),
  );

  return {
    canonical: `/${locale}${suffix}`,
    languages: {
      ...languages,
      "x-default": `/fr${suffix}`,
    },
  };
}
