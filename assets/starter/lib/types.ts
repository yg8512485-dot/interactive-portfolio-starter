/**
 * Shared types for the portfolio.
 * Everything you need to edit lives in `data/` — this file only describes the shape.
 */

export type Lang = "en" | "zh";

export interface Localized {
  en: string;
  zh: string;
}

export type CategoryId =
  | "character"
  | "ai-animation"
  | "blender-worlds"
  | "experimental"
  | "social";

export interface ProjectVideo {
  /** Path inside /public, e.g. "/videos/my-film.mp4", or a full external URL. */
  src: string;
  label: Localized;
  poster?: string;
  /**
   * When set, `src` points at a page on another platform (Xiaohongshu,
   * Instagram, YouTube...). The player embeds that platform's own player
   * and offers a "open on platform" link instead of streaming the file.
   */
  external?: ExternalVideo;
}

/** A clip hosted on a social platform rather than served from /public. */
export interface ExternalVideo {
  platform: "xiaohongshu" | "instagram" | "youtube" | "douyin" | "bilibili";
  /** Canonical page URL — used for the embed and the "open" link. */
  url: string;
  /** Direct video file URL when the platform exposes one. */
  file?: string;
  /** Short id extracted from the URL, shown as the platform reference. */
  ref?: string;
  /** Chinese title of the post, as published. */
  title?: Localized;
}

export interface Project {
  /** Unique slug. Also used in the shareable URL: /?project=my-slug */
  id: string;
  /** Display number, e.g. "01" */
  index: string;
  title: Localized;
  category: CategoryId;
  year: string;
  /** Poster image inside /public, e.g. "/thumbnails/my-cover.jpg" */
  cover: string;
  /** Optional short muted clip played on card hover. Keep it small. */
  preview?: string;
  /** Optional desktop-only teaser for the project archive. */
  archivePreview?: string;
  /** Full length clips shown in the project detail modal. */
  videos: ProjectVideo[];
  /**
   * Set when the work is published as still imagery only (no playable clip).
   * The modal then leads with the image gallery instead of a video player.
   */
  stillOnly?: boolean;
  duration?: string;
  orientation?: "landscape" | "portrait";
  archiveCover?: string;
  sourceNote?: Localized;
  /** Related PDF artwork and exact film stills retain separate provenance. */
  images?: { src: string; caption: Localized; origin?: Localized }[];
  /** One line teaser shown on the card / in lists. */
  summary: Localized;
  /** Confirmed responsibilities, when documented. */
  role?: Localized;
  /** Longer project description shown in the detail modal. */
  description: Localized;
  /** Creative concept / thinking behind the work. */
  concept: Localized;
  /** Production steps, in order. */
  process: Localized[];
  /**
   * The platform a social clip was published on, e.g. "小红书".
   * Shown as a small badge on the card and in the modal.
   */
  platform?: string;
  /** Featured projects appear in the "Selected Work" grid first. */
  featured: boolean;
  /** Marks sample data: the UI shows a clear "replace me" hint. Set to false for real work. */
  isPlaceholder: boolean;
  /** Magazine grid footprint on large screens. */
  span?: "wide" | "tall" | "normal";
}

export interface Category {
  id: CategoryId;
  index: string;
  name: Localized;
  subtitle: Localized;
  description: Localized;
}

export interface Direction {
  index: string;
  title: Localized;
  description: Localized;
}

export interface SocialLink {
  label: string;
  /** Empty string = not provided yet, the UI shows a placeholder. */
  url: string;
}

/** A scannable square placed beside the contact headline. */
export interface QrCard {
  id: string;
  /** Image inside /public, e.g. "/images/contact-code.png". */
  image: string;
  label: Localized;
  hint: Localized;
  alt: Localized;
  /** Optional target opened when the card itself is clicked. */
  href?: string;
}

export interface SiteConfig {
  brand: string;
  brandFull: string;
  seo: {
    title: Localized;
    description: Localized;
    shareImage?: string;
  };
  hero: {
    eyebrow: string;
    intro?: Localized;
    model?: string;
    mobileModel?: string;
    portraitPoster?: string;
    titleLines: Record<Lang, string[]>;
    subtitle: Localized;
    meta: string;
    /** A silent, looping background video. Leave empty to use the still. */
    video: string;
    /** Hero-specific still, also used when motion is reduced. */
    backgroundCover?: string;
    /** Clip opened by the "Watch reel" button. */
    reel: string;
    cover: string;
  };
  about: {
    name?: Localized;
    role?: Localized;
    location?: Localized;
    education?: { period: string; title: Localized; description: Localized }[];
    experience?: { period: string; title: Localized; description: Localized }[];
    honors?: { period: string; title: Localized }[];
    bio: Localized;
    philosophy: Localized;
    directions: Direction[];
    skills: string[];
  };
  contact: {
    /** Empty string = not provided yet. Never invent contact details. */
    emails: string[];
    socials: SocialLink[];
    /** Scannable codes shown next to the contact headline. */
    qr: QrCard[];
    note: Localized;
  };
  /**
   * Mainland China ICP filing number, e.g. "陕ICP备2024000000号-1".
   * Required by MIIT to be displayed in the footer once the site is served
   * from a mainland server. Leave empty to render nothing (current state).
   */
  icp?: string;
}
