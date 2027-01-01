import { Syne, DM_Sans, IBM_Plex_Mono } from "next/font/google";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { siteTitle } from "@/lib/metadata";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.portfolio-begraphix.com",
  ),
  title: siteTitle,
  icons: {
    icon: [{ url: "/brand/begraphix-logo.png", type: "image/png" }],
    apple: [{ url: "/brand/begraphix-logo.png", type: "image/png" }],
    shortcut: ["/brand/begraphix-logo.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#080808",
};

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const ibmMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
  preload: false,
});

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const localeHeader = (await headers()).get("x-next-intl-locale");
  const lang =
    localeHeader === "en" || localeHeader === "de" || localeHeader === "fr"
      ? localeHeader
      : "fr";
  return (
    <html lang={lang} className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://cdn.sanity.io" crossOrigin="anonymous" />
      </head>
      <body
        className={`${syne.variable} ${dmSans.variable} ${ibmMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
