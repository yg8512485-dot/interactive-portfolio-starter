"use client";

import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import type { Variants } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { desktopViewport, useDesktopViewport } from "@/lib/useDesktopViewport";
import { useMotionPreference } from "@/lib/useMotionPreference";
import { getProject, categoryById } from "@/data/projects";
import { IconArrowRight, IconArrowUpRight } from "@/components/Icons";
import { useLanguage } from "@/components/LanguageProvider";
import { Picture } from "@/components/Picture";
import { ProjectCard } from "@/components/ProjectCard";
import type { ProjectOpenHandler } from "@/lib/coverFlight";
import type { Project } from "@/lib/types";

const featured = ["hen", "neon-environments", "gilded-visions"]
  .map(getProject)
  .filter((project): project is Project => Boolean(project));

const slideVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0.6,
    x: `${9 * direction}%`,
    clipPath: direction > 0 ? "inset(0% 0% 0% 15%)" : "inset(0% 15% 0% 0%)",
  }),
  current: { opacity: 1, x: "0%", clipPath: "inset(0% 0% 0% 0%)" },
  leave: (direction: number) => ({ opacity: 0.18, x: `${-7 * direction}%` }),
};

function FeaturedSlide({ project, mode, direction, onOpen }: {
  project: Project;
  mode: "slide" | "fade" | "instant";
  direction: number;
  onOpen: ProjectOpenHandler;
}) {
  const { pick } = useLanguage();
  const present = useIsPresent();
  const slide = mode === "slide";
  const fade = mode === "fade";

  return (
    <motion.div
      className="featured-work__slide"
      inert={!present}
      aria-hidden={!present || undefined}
      custom={direction}
      variants={slideVariants}
      initial={slide ? "enter" : fade && { opacity: 0.6, y: 6 }}
      animate={slide ? "current" : fade ? { opacity: 1, y: 0 } : undefined}
      exit={slide ? "leave" : undefined}
      transition={{ duration: slide ? 0.6 : fade ? 0.36 : 0, ease: [0.22, 1, 0.36, 1] }}
    >
      <ProjectCard project={project} lead coverOnly interactive={present} onOpen={onOpen} />
      <div className="featured-work__title" aria-hidden="true">
        <span>{pick(categoryById(project.category).name)}</span>
        <p>{pick(project.title)}</p>
      </div>
    </motion.div>
  );
}

function scrollRange(section: HTMLElement, pin: HTMLElement) {
  return {
    offset: section.getBoundingClientRect().top - parseFloat(getComputedStyle(pin).top),
    travel: section.offsetHeight - pin.offsetHeight,
  };
}

export function FeaturedWork({ onOpen }: { onOpen: ProjectOpenHandler }) {
  const { pick, t } = useLanguage();
  const reduce = useMotionPreference();
  const desktop = useDesktopViewport();
  const animated = desktop && !reduce;
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const choicesRef = useRef<HTMLDivElement>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [selection, setSelection] = useState({ index: 0, direction: 1, announce: false });
  const project = featured[selection.index];
  const adjacent = [-1, 1].map((direction) => ({
    direction,
    index: (selection.index + featured.length + direction) % featured.length,
    label: t(direction < 0 ? "work.previousProject" : "work.nextProject"),
  }));

  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    if (!section || !pin || reduce || featured.length < 2) return;
    const viewport = desktopViewport();
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!viewport.matches) return;
      const { offset, travel } = scrollRange(section, pin);
      if (travel <= 0) return;
      const progress = Math.max(0, Math.min(1, -offset / travel));
      const index = Math.round(progress * (featured.length - 1));
      section.style.setProperty("--reel-progress", String(progress));
      setSelection((current) => index === current.index ? current : {
        index, direction: Math.sign(index - current.index), announce: false,
      });
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [reduce]);

  const select = (index: number, direction?: number) => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    if (!reduce && section && pin && featured.length > 1 && getComputedStyle(pin).position === "sticky") {
      const { offset, travel } = scrollRange(section, pin);
      window.scrollTo({ top: window.scrollY + offset + travel * index / (featured.length - 1), behavior: "instant" });
    }
    setSelection((current) => index === current.index ? current : {
      index, direction: direction ?? Math.sign(index - current.index), announce: true,
    });
  };

  const onArrow = (event: KeyboardEvent<HTMLElement>) => {
    if (!desktop || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    const target = adjacent.find((item) => item.direction === direction);
    if (!target) return;
    select(target.index, direction);
    choicesRef.current?.querySelectorAll("button")[target.index]?.focus({ preventScroll: true });
  };

  if (!project) return null;

  return (
    <section
      ref={sectionRef}
      className="featured-work"
      aria-label={t("work.program")}
      onKeyDown={onArrow}
      style={{ "--reel-transitions": Math.max(0, featured.length - 1) } as CSSProperties}
    >
      <div ref={pinRef} className="featured-work__pin">
        <div className="featured-work__window">
          {adjacent.map(({ direction, index, label }) => {
            const entry = featured[index];
            if (!entry) return null;
            return (
              <button key={direction}
                className={`featured-work__edge featured-work__edge--${direction < 0 ? "previous" : "next"}`}
                type="button"
                aria-label={`${label}: ${pick(entry.title)}`}
                data-emphasized={pointed === index || focused === index || undefined}
                onClick={() => select(index, direction)}>
                <Picture src={entry.cover} alt="" sizes="18vw" />
                <span className="featured-work__edge-arrow" aria-hidden="true"><IconArrowRight size={17} /></span>
              </button>
            );
          })}
          <div className="featured-work__stage">
            {animated ? (
              <AnimatePresence initial={false} custom={selection.direction}>
                <FeaturedSlide key={project.id} project={project} mode="slide"
                  direction={selection.direction} onOpen={onOpen} />
              </AnimatePresence>
            ) : (
              <FeaturedSlide key={project.id} project={project} mode={reduce ? "instant" : "fade"}
                direction={selection.direction} onOpen={onOpen} />
            )}
          </div>
        </div>

        <div className="featured-work__index">
          <p className="work-gallery__label">{t("work.program")}</p>
          <div className="featured-work__choices" ref={choicesRef} role="group" aria-label={t("work.program")}>
            {featured.map((entry, index) => (
              <button
                className="featured-work__choice"
                key={entry.id}
                type="button"
                onClick={() => select(index)}
                onPointerEnter={(event) => {
                  if (desktop && event.pointerType === "mouse") setPointed(index);
                }}
                onPointerLeave={() => setPointed(null)}
                onFocus={(event) => {
                  if (desktop && event.currentTarget.matches(":focus-visible")) setFocused(index);
                }}
                onBlur={() => setFocused(null)}
                aria-label={pick(entry.title)}
                aria-description={pick(categoryById(entry.category).name)}
                aria-pressed={selection.index === index}
              >
                <Picture src={entry.cover} alt="" sizes="80px" />
                <span>
                  <span className="featured-work__name">{pick(entry.title)}</span>
                  <span className="featured-work__category">{pick(categoryById(entry.category).name)}</span>
                </span>
                <IconArrowUpRight size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="featured-work__summary">{pick(project.summary)}</p>
          <span role="status" className="sr-only">{selection.announce ? pick(project.summary) : ""}</span>
          <div className="featured-work__scroll">
            <div className="featured-work__track" aria-hidden="true" />
            <p>{t("work.scrollProjects")}</p>
            <span aria-hidden="true">{String(selection.index + 1).padStart(2, "0")} / {String(featured.length).padStart(2, "0")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
