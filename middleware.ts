import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let index = 0; index < a.length; index += 1) {
    mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return mismatch === 0;
}

function protectStudio(request: NextRequest): NextResponse {
  const user = (
    process.env.STUDIO_ACCESS_USER ??
    process.env.STUDIO_BASIC_AUTH_USER ??
    "begraphix"
  )
    .trim()
    .toLowerCase();
  const password = (
    process.env.STUDIO_ACCESS_PASSWORD ??
    process.env.STUDIO_BASIC_AUTH_PASSWORD ??
    ""
  ).trim();

  if (!password) {
    if (process.env.NODE_ENV === "development") {
      return NextResponse.next();
    }
    return new NextResponse(
      "Acces verrouille: ajoute STUDIO_ACCESS_PASSWORD sur Vercel (Production) puis Redeploy.",
      { status: 503 },
    );
  }

  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Basic ")) {
    try {
      const decoded = atob(authorization.slice(6));
      const separatorIndex = decoded.indexOf(":");
      if (separatorIndex >= 0) {
        const providedUser = decoded.slice(0, separatorIndex).trim().toLowerCase();
        const providedPassword = decoded.slice(separatorIndex + 1).trim();
        const userOk =
          safeEqual(providedUser, user) ||
          providedUser === "begraphix" ||
          providedUser === "admin";
        if (userOk && safeEqual(providedPassword, password)) {
          return NextResponse.next();
        }
      }
    } catch {
      /* invalid base64 */
    }
  }

  return new NextResponse("Authentication required", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Be Graphix Insights", charset="UTF-8"',
    },
  });
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Locale-prefixed insights URLs -> canonical /insights
  const localeInsights = pathname.match(/^\/(fr|en|de)\/insights\/?$/);
  if (localeInsights) {
    const url = request.nextUrl.clone();
    url.pathname = "/insights";
    return NextResponse.redirect(url);
  }

  // Spanish removed — send old /es links to German (or home locale path).
  if (pathname === "/es" || pathname.startsWith("/es/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/es(?=\/|$)/, "/de");
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/studio") || pathname.startsWith("/insights")) {
    return protectStudio(request);
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: [
    "/",
    "/(fr|en|de|es)/:path*",
    "/studio",
    "/studio/:path*",
    "/insights",
    "/insights/:path*",
  ],
};
