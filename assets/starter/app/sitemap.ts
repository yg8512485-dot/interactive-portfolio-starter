import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/siteUrl";

/**
 * Same reason as `robots.ts`: the `output: "export"` target needs metadata
 * routes to be static. `lastModified` is therefore frozen at build time, which
 * is exactly the intended semantics for a single-page portfolio.
 */
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_URL}/`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
      alternates: {
        languages: { en: `${SITE_URL}/`, "zh-CN": `${SITE_URL}/` },
      },
    },
  ];
}
