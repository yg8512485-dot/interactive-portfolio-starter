import mobileVideos from "@/data/mobile-videos.json";

const mobileVideoSources = new Set<string>(mobileVideos);

/** Keep the current source when no smaller encode is available. */
export function mobileVideoSource(src: string): string {
  return mobileVideoSources.has(src) ? src.replace("/videos/", "/videos/mobile/") : src;
}

/**
 * Path helpers for the generated WebP derivatives.
 *
 * `scripts/optimize-images.mjs` writes, next to every `foo.jpg`:
 *   foo.webp     long edge <= 1200px
 *   foo-sm.webp  long edge <= 600px
 */
const RASTER = /\.(jpe?g|png)$/i;

export function webpLarge(src: string): string | null {
  return RASTER.test(src) ? src.replace(RASTER, ".webp") : null;
}

export function webpSmall(src: string): string | null {
  return RASTER.test(src) ? src.replace(RASTER, "-sm.webp") : null;
}

/** 1600px long edge — used by the modal, where the plate is shown near full size. */
export function webpFull(src: string): string | null {
  return RASTER.test(src) ? src.replace(RASTER, "-lg.webp") : null;
}
