import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/siteUrl";

/**
 * `force-static` is required by the `output: "export"` target: metadata route
 * handlers are dynamic by default and a static bundle has no server to run
 * them. The output is constant anyway, so the Vercel target is unaffected.
 */
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
