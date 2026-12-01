import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./archive-orbit.css";
import "./life-space.css";
import { site } from "@/data/site";
import { SITE_URL } from "@/lib/siteUrl";
import { publicAsset } from "@/lib/publicAsset";

const shareImage = site.seo.shareImage
  ? new URL(publicAsset(site.seo.shareImage), `${SITE_URL}/`).href
  : undefined;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: site.seo.title.en,
    template: `%s — ${site.brandFull}`,
  },
  description: site.seo.description.en,
  applicationName: site.brandFull,
  keywords: [
    "3D artist",
    "3D modeling",
    "AI animation",
    "Blender animation",
    "digital creator",
    "visual designer",
    "creative portfolio",
    "3D 建模",
    "AI 生成动画",
    "Blender 场景动画",
  ],
  authors: [{ name: site.brandFull }],
  openGraph: {
    type: "website",
    siteName: site.brandFull,
    title: site.seo.title.en,
    description: site.seo.description.en,
    url: `${SITE_URL}/`,
    locale: "en_US",
    alternateLocale: "zh_CN",
    images: shareImage ? [{ url: shareImage, alt: site.seo.title.en }] : undefined,
  },
  twitter: {
    card: "summary_large_image",
    title: site.seo.title.en,
    description: site.seo.description.en,
    images: shareImage ? [shareImage] : undefined,
  },
  icons: {
    icon: `${SITE_URL}/icon.svg`,
    shortcut: `${SITE_URL}/icon.svg`,
    apple: `${SITE_URL}/icon.svg`,
  },
  alternates: {
    canonical: `${SITE_URL}/`,
    languages: { en: `${SITE_URL}/`, "zh-CN": `${SITE_URL}/` },
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#08090B",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
