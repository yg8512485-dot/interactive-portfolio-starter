"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { IconArrowLeft, IconClose } from "@/components/Icons";
import { useLanguage } from "@/components/LanguageProvider";
import { useMotionPreference } from "@/lib/useMotionPreference";

export type ProjectChapter = {
  id: "media" | "overview" | "stills" | "next";
  label: string;
};

export function ProjectChapterNav({ chapters, scrollRef, previous, onPrevious, onClose, closeRef }: {
  chapters: ProjectChapter[];
  scrollRef: RefObject<HTMLDivElement | null>;
  previous: string | null;
  onPrevious: () => void;
  onClose: () => void;
  closeRef: RefObject<HTMLButtonElement | null>;
}) {
  const { t } = useLanguage();
  const reduce = useMotionPreference();
  const navRef = useRef<HTMLDivElement>(null);
  const chaptersRef = useRef<HTMLElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const firstChapter = chapters[0].id;
  const [active, setActive] = useState<string>(firstChapter);

  useEffect(() => {
    const viewport = scrollRef.current;
    const nav = navRef.current;
    const content = nav?.parentElement;
    const line = lineRef.current;
    if (!viewport || !nav || !content || !line) return;
    const anchors = Array.from(content.querySelectorAll<HTMLElement>("[data-project-chapter]"));
    let frame: number | undefined;
    let revealObserver: IntersectionObserver | undefined;

    const update = () => {
      frame = undefined;
      const range = viewport.scrollHeight - viewport.clientHeight;
      const progress = range > 0 ? Math.max(0, Math.min(1, viewport.scrollTop / range)) : 0;
      line.style.transform = `scaleX(${progress})`;
      const marker = viewport.getBoundingClientRect().top + nav.offsetHeight + 34;
      let current: string = firstChapter;
      for (const section of anchors) {
        const id = section.dataset.projectChapter;
        if (id && section.getBoundingClientRect().top <= marker) current = id;
      }
      if (progress >= 0.998) current = anchors.at(-1)?.dataset.projectChapter ?? current;
      setActive(current);
    };

    const schedule = () => {
      if (frame === undefined) frame = window.requestAnimationFrame(update);
    };

    const syncMotion = () => {
      revealObserver?.disconnect();
      delete content.dataset.scrollMotion;
      if (!reduce && typeof IntersectionObserver !== "undefined") {
        revealObserver = new IntersectionObserver((entries, observer) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.setAttribute("data-revealed", "true");
            observer.unobserve(entry.target);
          }
        }, { root: viewport, rootMargin: "0px 0px -8% 0px", threshold: 0.13 });
        const reveals = content.querySelectorAll("[data-project-reveal]:not([data-revealed])");
        reveals.forEach((element) => revealObserver?.observe(element));
        content.dataset.scrollMotion = "on";
      }
      schedule();
    };

    const sizeObserver = new ResizeObserver(schedule);
    sizeObserver.observe(content);
    viewport.addEventListener("scroll", schedule, { passive: true });
    syncMotion();
    return () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      revealObserver?.disconnect();
      delete content.dataset.scrollMotion;
      viewport.removeEventListener("scroll", schedule);
    };
  }, [firstChapter, reduce, scrollRef]);

  useEffect(() => {
    const strip = chaptersRef.current;
    const current = strip?.querySelector('[aria-current="location"]');
    if (!strip || !current) return;
    const frame = strip.getBoundingClientRect();
    const tab = current.getBoundingClientRect();
    const inset = tab.left < frame.left ? tab.left - frame.left
      : Math.max(0, tab.right - frame.right);
    if (inset) strip.scrollBy({ left: inset, behavior: reduce ? "instant" : "smooth" });
  }, [active, reduce]);

  const moveTo = (id: ProjectChapter["id"]) => {
    const viewport = scrollRef.current;
    const nav = navRef.current;
    const target = nav?.parentElement?.querySelector(`[data-project-chapter="${id}"]`);
    if (!viewport || !nav || !target) return;
    const distance = target.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
    viewport.scrollTo({ top: viewport.scrollTop + distance - nav.offsetHeight - 18, behavior: reduce ? "instant" : "smooth" });
  };

  return (
    <div ref={navRef} className="project-detail-nav">
      <button type="button" className="project-detail-nav__previous" onClick={onPrevious}
        disabled={!previous} aria-label={previous ? `${t("modal.previous")}: ${previous}` : t("modal.previous")}>
        <IconArrowLeft size={17} />
        <span>{t("modal.previousShort")}</span>
      </button>
      <nav ref={chaptersRef} className="project-detail-nav__chapters" aria-label={t("modal.chapters")}>
        {chapters.map((chapter) => (
          <button
            key={chapter.id}
            type="button"
            data-chapter={chapter.id}
            aria-current={active === chapter.id ? "location" : undefined}
            onClick={() => moveTo(chapter.id)}
          >
            {chapter.label}
          </button>
        ))}
      </nav>
      <button ref={closeRef} type="button" className="project-detail-nav__close" onClick={onClose} aria-label={t("modal.close")}>
        <IconClose size={21} />
      </button>
      <span ref={lineRef} className="project-read-progress" aria-hidden="true" />
    </div>
  );
}
