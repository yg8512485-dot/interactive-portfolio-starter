"use client";

import { publicAsset } from "@/lib/publicAsset";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { desktopViewport, useDesktopViewport } from "@/lib/useDesktopViewport";
import { useMotionPreference } from "@/lib/useMotionPreference";
import { useLanguage } from "@/components/LanguageProvider";
import { IconArrowUpRight } from "@/components/Icons";
import { Picture } from "@/components/Picture";
import { categoryById } from "@/data/projects";
import type { ProjectOpenHandler } from "@/lib/coverFlight";
import type { Project } from "@/lib/types";

interface ProjectCardProps {
  project: Project;
  lead?: boolean;
  coverOnly?: boolean;
  archive?: boolean;
  listing?: "selected" | "archive";
  orbitCaption?: boolean;
  tabIndex?: number;
  interactive?: boolean;
  onOpen: ProjectOpenHandler;
}

export function ProjectCard({ project, lead = false, coverOnly = false, archive = false,
  listing, orbitCaption = false, tabIndex, interactive = true, onOpen }: ProjectCardProps) {
  const { t, pick } = useLanguage();
  const reduce = useMotionPreference();
  const desktop = useDesktopViewport();
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLSpanElement>(null);
  const [hovering, setHovering] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [requestedStill, setRequestedStill] = useState(false);
  const [loadedStill, setLoadedStill] = useState(false);
  const compact = listing === "archive";
  const cover = (archive && project.archiveCover) || project.cover;
  const clip = compact ? undefined : project.preview ?? (desktop && !coverOnly ? project.archivePreview : undefined);
  const hasClip = !project.stillOnly && Boolean(clip);
  const previewSrc = hasClip && !reduce && !failed ? publicAsset(clip ?? "") : undefined;
  const alternateStill = !coverOnly && !compact ? project.images?.find(({ src }) => src !== cover) : undefined;
  const previewKind = hasClip && !failed ? "video" : alternateStill ? "still" : "cover";
  const active = interactive && (hovering || keyboardFocus);
  const previewing = active && Boolean(previewSrc);
  const showStill = desktop && !reduce && previewKind === "still";
  const previewLabel = t(reduce ? "work.view"
    : previewKind === "video" ? "work.mutedPreview"
      : previewKind === "still" ? "work.moreStills" : "work.platformPreview");
  const title = pick(project.title);
  const category = listing || orbitCaption ? pick(categoryById(project.category).name) : undefined;
  const cardSizes = lead ? "(min-width: 1024px) 67vw, 94vw" : "(min-width: 768px) 39vw, 94vw";
  const archiveSizes = project.orientation === "portrait" ? "300px" : "(min-width: 1024px) 42vw, 82vw";
  const listingSizes = compact
    ? "(min-width: 68rem) 23vw, (min-width: 46rem) 30vw, 45vw"
    : "(min-width: 46rem) 30vw, 90vw";
  const meta = [project.platform, project.year === "—" ? undefined : project.year, project.duration]
    .filter(Boolean).join(" · ");

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !previewSrc || !previewing) return;
    let active = true;
    const start = () => {
      if (video.getAttribute("src") !== previewSrc) video.src = previewSrc;
      video.play().then(() => {
        if (active) setPlaying(true);
      }).catch(() => {
        if (active) setFailed(true);
      });
    };
    const timer = window.setTimeout(start, keyboardFocus ? 0 : 130);
    return () => {
      active = false;
      window.clearTimeout(timer);
      video.pause();
    };
  }, [keyboardFocus, previewSrc, previewing]);

  useEffect(() => {
    if (!active || !showStill || requestedStill) return;
    const timeout = window.setTimeout(() => setRequestedStill(true), keyboardFocus ? 0 : 170);
    return () => window.clearTimeout(timeout);
  }, [active, keyboardFocus, requestedStill, showStill]);

  const moveArtwork = (event: PointerEvent<HTMLSpanElement>) => {
    if (compact || reduce || event.pointerType !== "mouse" || !desktopViewport().matches) return;
    const frame = event.currentTarget;
    const bounds = frame.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    frame.style.setProperty("--art-origin-x", `${x * 100}%`);
    frame.style.setProperty("--art-origin-y", `${y * 100}%`);
    frame.style.setProperty("--art-shift-x", `${(0.5 - x) * 13}px`);
    frame.style.setProperty("--art-shift-y", `${(0.5 - y) * 10}px`);
    frame.style.setProperty("--art-turn-x", `${(0.5 - y) * 7}deg`);
    frame.style.setProperty("--art-turn-y", `${(x - 0.5) * 9}deg`);
  };

  const resetArtwork = (event: PointerEvent<HTMLSpanElement>) => {
    for (const property of ["--art-origin-x", "--art-origin-y", "--art-shift-x", "--art-shift-y", "--art-turn-x", "--art-turn-y"]) {
      event.currentTarget.style.removeProperty(property);
    }
  };

  return (
    <button
      type="button"
      tabIndex={tabIndex}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovering(true);
      }}
      onPointerLeave={() => {
        setHovering(false);
        if (!keyboardFocus) setPlaying(false);
      }}
      onFocus={(event) => setKeyboardFocus(event.currentTarget.matches(":focus-visible"))}
      onBlur={() => {
        setKeyboardFocus(false);
        if (!hovering) setPlaying(false);
      }}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        setHovering(false);
        setKeyboardFocus(false);
        setPlaying(false);
        onOpen(project.id, frameRef.current ?? undefined);
      }}
      data-preview-kind={!coverOnly && !compact ? previewKind : undefined}
      data-cursor="media"
      data-cursor-label={t("work.openHint")}
      aria-label={`${t("work.view")}: ${title}`}
      className={`gallery-card${lead ? " gallery-card--lead" : ""}${coverOnly ? " gallery-card--cover" : ""}`}
    >
      <span ref={frameRef} className="gallery-card__frame" data-portrait={project.orientation === "portrait" || undefined}
        onPointerMove={moveArtwork} onPointerLeave={resetArtwork}>
        <Picture
          src={cover}
          alt=""
          priority={coverOnly || (archive && interactive)}
          decoding="async"
          sizes={listing ? listingSizes : archive ? archiveSizes : cardSizes}
          draggable={archive ? false : undefined}
          className="gallery-card__image"
        />
        {previewSrc && (
          <video
            ref={videoRef}
            className={`gallery-card__preview${playing && previewing ? " is-visible" : ""}`}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            onError={() => setFailed(true)}
          />
        )}
        {alternateStill && showStill && requestedStill && (
          <Picture
            src={alternateStill.src}
            alt=""
            sizes="(min-width: 1024px) 28vw, 1px"
            loading="eager"
            draggable={archive ? false : undefined}
            className={`gallery-card__peek${loadedStill && active ? " is-visible" : ""}`}
            onLoad={() => setLoadedStill(true)}
          />
        )}
        {!coverOnly && !compact && (
          <span className="gallery-card__preview-type" aria-hidden="true">
            <span className="gallery-card__preview-mark" />{previewLabel}
          </span>
        )}
        <span className="gallery-card__action" aria-hidden="true">{t("work.view")}</span>
        <span className="gallery-card__open" aria-hidden="true"><IconArrowUpRight size={18} /></span>
      </span>
      {orbitCaption && (
        <span className="gallery-card__orbit-caption" aria-hidden="true">
          <span className="gallery-card__orbit-labels">
            <span>{category}</span>
            <span>{title}</span>
          </span>
          <span className="gallery-card__orbit-open">
            {pick({ zh: "查看", en: "Open" })}<IconArrowUpRight size={15} />
          </span>
        </span>
      )}
      {!coverOnly && !archive && (
        <span className="gallery-card__caption">
          {category && <span className="gallery-card__category">{category}</span>}
          <span className="gallery-card__caption-top">
            <span className="gallery-card__title serif-display">{title}</span>
            {meta && !listing && <span className="gallery-card__meta work-gallery__label">{meta}</span>}
          </span>
          {!compact && <span className="gallery-card__summary">{pick(project.summary)}</span>}
        </span>
      )}
    </button>
  );
}
