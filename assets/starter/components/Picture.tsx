import { publicAsset } from "@/lib/publicAsset";
import type { ImgHTMLAttributes } from "react";
import { webpFull, webpLarge, webpSmall } from "@/lib/media";

interface PictureProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet"> {
  src: string;
  alt: string;
  /** Viewport-relative hint for the browser's source selection. */
  sizes?: string;
  /** Skip lazy loading for above-the-fold artwork. */
  priority?: boolean;
  /**
   * `card` serves the 600/1200 pair used by grid plates.
   * `full` serves the 1200/1600 pair for the modal, where the image is shown
   * near its native size and needs to stay sharp on 2x displays.
   */
  variant?: "card" | "full";
}

/**
 * Renders a JPG/PNG through a `<picture>` that offers WebP first and falls back
 * to the original file. The wrapper uses `display: contents` so the inner `<img>`
 * keeps the exact layout behaviour of the element it replaced.
 */
export function Picture({
  src,
  alt,
  sizes = "100vw",
  priority = false,
  variant = "card",
  loading,
  ...rest
}: PictureProps) {
  const large = webpLarge(src);
  const small = webpSmall(src);
  const full = webpFull(src);

  if (!large || !small || !full) {
    return <img src={publicAsset(src)} alt={alt} loading={loading ?? (priority ? undefined : "lazy")} {...rest} />;
  }

  const srcSet =
    variant === "full" ? `${publicAsset(large)} 1200w, ${publicAsset(full)} 1600w` : `${publicAsset(small)} 600w, ${publicAsset(large)} 1200w`;

  return (
    <picture style={{ display: "contents" }}>
      {variant === "full" && (
        <source media="(max-width: 639px)" type="image/webp" srcSet={`${publicAsset(small)} 600w, ${publicAsset(large)} 1200w`} sizes={sizes} />
      )}
      <source type="image/webp" srcSet={srcSet} sizes={sizes} />
      <img
        src={publicAsset(src)}
        alt={alt}
        loading={loading ?? (priority ? undefined : "lazy")}
        decoding="async"
        {...rest}
      />
    </picture>
  );
}
