import { BASE_PATH } from "@/lib/publicAsset";

const domain = process.env.NEXT_PUBLIC_SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  || "http://localhost:3112";

export const SITE_URL = domain.replace(/\/+$/, "") + BASE_PATH;
