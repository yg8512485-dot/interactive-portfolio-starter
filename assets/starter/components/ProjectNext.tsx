"use client";

import { useIsPresent } from "framer-motion";
import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { IconArrowRight } from "@/components/Icons";
import { Picture } from "@/components/Picture";
import { useLanguage } from "@/components/LanguageProvider";
import { useMotionPreference } from "@/lib/useMotionPreference";
import type { Project } from "@/lib/types";

export function ProjectNext({ project, scrollRef, onOpen }: {
  project: Project;
  scrollRef: RefObject<HTMLDivElement | null>;
  onOpen: (id: string) => void;
}) {
  const { pick, t } = useLanguage();
  const reduce = useMotionPreference();
  const isPresent = useIsPresent();
  const trackRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const title = pick(project.title);
  const next = t("modal.next");

  useEffect(() => {
    const viewport = scrollRef.current;
    const track = trackRef.current;
    const button = buttonRef.current;
    if (!viewport || !track || !button || reduce || !isPresent) return;

    let touchStartY: number | null = null;
    let lastScrollTop = viewport.scrollTop;
    let frame = 0;
    let opened = false;
    let advanceUntil = 0;

    const remaining = (scrollTop = viewport.scrollTop) => viewport.scrollHeight - viewport.clientHeight - scrollTop;
    const travel = () => Math.max(1, track.offsetHeight - button.offsetHeight);
    const open = () => {
      if (opened) return;
      opened = true;
      onOpen(project.id);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.deltaY <= 0 || Math.abs(event.deltaX) > event.deltaY) {
        advanceUntil = 0;
        return;
      }
      // A passive wheel event can arrive after the browser already moved the viewport.
      const distance = remaining(lastScrollTop);
      advanceUntil = distance < travel() * 0.9 ? performance.now() + 600 : 0;
      if (advanceUntil && distance < 2) open();
    };

    // A deliberate second swipe at the end advances, without hijacking the scroll to the last image.
    const onTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches.length === 1 && remaining() <= 2 ? event.touches[0].clientY : null;
    };
    const onTouchEnd = (event: TouchEvent) => {
      const end = event.changedTouches[0];
      if (touchStartY !== null && end && touchStartY - end.clientY > 56 && remaining() <= 2) open();
      touchStartY = null;
    };

    const update = (canAdvance: boolean) => {
      frame = 0;
      const currentScrollTop = viewport.scrollTop;
      const distance = remaining();
      const progress = Math.min(1, Math.max(0, 1 - distance / travel()));
      track.style.setProperty("--next-progress", String(progress));

      if (canAdvance && currentScrollTop > lastScrollTop && distance < 2 && performance.now() < advanceUntil) open();
      lastScrollTop = currentScrollTop;
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(() => update(true));
    };
    viewport.addEventListener("scroll", schedule, { passive: true });
    viewport.addEventListener("wheel", onWheel, { passive: true });
    viewport.addEventListener("touchstart", onTouchStart, { passive: true });
    viewport.addEventListener("touchend", onTouchEnd, { passive: true });
    update(false);
    return () => {
      window.cancelAnimationFrame(frame);
      viewport.removeEventListener("scroll", schedule);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("touchstart", onTouchStart);
      viewport.removeEventListener("touchend", onTouchEnd);
      track.style.removeProperty("--next-progress");
    };
  }, [isPresent, onOpen, project.id, reduce, scrollRef]);

  return (
    <div className="project-next" data-project-chapter="next" ref={trackRef}>
      <button ref={buttonRef} type="button" className="project-next__button group border-line"
        aria-label={`${next}: ${title}`}
        onClick={() => onOpen(project.id)}>
        <span className="project-next__art" aria-hidden="true">
          <Picture src={project.cover} alt="" sizes="(min-width: 1024px) 90vw, 100vw" className="project-next__image" />
        </span>
        <span className="project-next__text">
          <span className="project-next__label eyebrow text-muted-2">{next}</span>
          <span className="project-next__name">
            {title}
            <IconArrowRight size={24} />
          </span>
          <span className="project-next__hint">{t("modal.scrollNext")}</span>
        </span>
        <span className="project-next__line" aria-hidden="true" />
      </button>
    </div>
  );
}
