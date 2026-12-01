"use client";

import { motion, useMotionValue, useMotionValueEvent, useSpring } from "framer-motion";
import type { MotionStyle } from "framer-motion";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import { ArchiveAtmosphere } from "@/components/ArchiveAtmosphere";
import { ArchiveFish } from "@/components/ArchiveFish";
import { IconArrowRight } from "@/components/Icons";
import { ProjectCard } from "@/components/ProjectCard";
import { useLanguage } from "@/components/LanguageProvider";
import { categoryById } from "@/data/projects";
import type { ProjectOpenHandler } from "@/lib/coverFlight";
import type { Project } from "@/lib/types";
import { useMotionPreference } from "@/lib/useMotionPreference";

interface ArchiveOrbitProps {
  entries: Project[];
  initialIndex: number;
  menu: ReactNode;
  onIndexChange: (index: number) => void;
  onOpen: ProjectOpenHandler;
}

const travelPerProject = 188;
const finalProjectHold = 96;
const visibleSlots = [0, -1, 1, -2, 2, -3, 3, -4, 4];
const numberLabel = (number: number) => String(number).padStart(2, "0");

export function archiveProjectOffset(index: number) {
  return index * travelPerProject;
}

export function ArchiveOrbit({ entries, initialIndex, menu, onIndexChange, onOpen }: ArchiveOrbitProps) {
  const { t, pick } = useLanguage();
  const reduce = useMotionPreference();
  const track = useRef<HTMLDivElement>(null);
  const stepRef = useRef(initialIndex);
  const [step, setStep] = useState(initialIndex);
  const target = useMotionValue(initialIndex);
  const orbit = useSpring(target, { stiffness: 140, damping: 26, mass: 0.72, restDelta: 0.002 });
  const lastIndex = entries.length - 1;
  const travel = archiveProjectOffset(lastIndex) + finalProjectHold;
  const selected = entries[step];
  const panels = visibleSlots.flatMap((offset) => {
    const slot = step + offset;
    return entries[slot] ? [{ slot, offset, project: entries[slot] }] : [];
  });

  const updateStep = useCallback((value: number) => {
    const nearest = Math.max(0, Math.min(lastIndex, Math.round(value)));
    if (stepRef.current === nearest) return;
    stepRef.current = nearest;
    setStep(nearest);
    onIndexChange(nearest);
  }, [lastIndex, onIndexChange]);

  useMotionValueEvent(orbit, "change", updateStep);

  const syncScroll = useCallback((jump = false) => {
    const node = track.current;
    if (!node || !node.offsetHeight) return;
    const top = node.getBoundingClientRect().top;
    const position = Math.max(0, Math.min(lastIndex, -top / travelPerProject));
    if (jump || reduce) {
      if (position !== target.get() || position !== orbit.get()) {
        target.jump(position);
        orbit.jump(position);
        updateStep(position);
      }
      return;
    }
    const lag = position - orbit.get();
    if (Math.abs(lag) > 4) orbit.jump(position - Math.sign(lag) * 4);
    if (position !== target.get()) target.set(position);
  }, [lastIndex, orbit, reduce, target, updateStep]);

  useLayoutEffect(() => {
    const node = track.current;
    if (!node) return;
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        syncScroll();
      });
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(node);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [syncScroll]);

  const goTo = (index: number, jump = false) => {
    const node = track.current;
    if (!node || index < 0 || index > lastIndex) return;
    window.scrollBy({
      top: node.getBoundingClientRect().top + archiveProjectOffset(index),
      behavior: "instant",
    });
    syncScroll(jump);
  };

  const advance = (amount: number) => goTo(Math.round(target.get()) + amount);

  const onKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if ((event.target as HTMLElement).closest(".work-archive__menu") && event.key !== "Escape") return;
    const current = Math.round(target.get());
    if ((event.key === "ArrowDown" && current === lastIndex) || (event.key === "ArrowUp" && current === 0)) return;
    switch (event.key) {
      case "ArrowUp":
      case "ArrowLeft":
        advance(-1);
        break;
      case "ArrowDown":
      case "ArrowRight":
        advance(1);
        break;
      case "Home":
        goTo(0, true);
        break;
      case "End":
        goTo(lastIndex, true);
        break;
      case "Escape":
        event.currentTarget.querySelector<HTMLAnchorElement>(".gallery-orbit__exit")?.focus({ preventScroll: true });
        break;
      default:
        return;
    }
    event.preventDefault();
    if (event.key !== "Escape") event.currentTarget.focus({ preventScroll: true });
  };

  return (
    <div ref={track} className="gallery-orbit" data-single={lastIndex === 0 || undefined}
      style={{ height: `calc(${travel}px + var(--orbit-height))` }}>
      <div className="gallery-orbit__stage" tabIndex={0} role="region"
        aria-label={t("work.orbit")} aria-describedby="work-orbit-hint" onKeyDown={onKeys}>
        {menu}
        <motion.div className="gallery-orbit__view"
          style={{ "--orbit-position": reduce ? step : orbit } as MotionStyle}>
          {!reduce && <ArchiveAtmosphere orbit={orbit} />}
          {!reduce && <ArchiveFish />}
          <div className="gallery-orbit__camera" onDragStart={(event) => event.preventDefault()}>
            {panels.map(({ project, slot, offset }) => (
              <div className="gallery-orbit__panel" key={slot} data-project={project.id}
                data-portrait={project.orientation === "portrait" || undefined}
                data-front={offset === 0 || undefined} inert={Math.abs(offset) > 2}
                style={{ "--orbit-slot": slot } as CSSProperties}>
                <ProjectCard project={project} archive orbitCaption={offset === 0} tabIndex={offset === 0 ? 0 : -1}
                  interactive={offset === 0} onOpen={onOpen} />
              </div>
            ))}
          </div>
          <span id="work-orbit-hint" className="gallery-orbit__hint">
            {t(step === lastIndex ? "work.orbitContinue" : "work.orbitScroll")}
          </span>
        </motion.div>
        <div className="gallery-orbit__toolbar">
          <div className="gallery-orbit__caption" aria-live="polite" aria-atomic="true">
            <p>{pick(categoryById(selected.category).name)}</p>
            <h4 className="serif-display">{pick(selected.title)}</h4>
          </div>
          {lastIndex > 0 && (
            <div className="gallery-orbit__controls">
              <button type="button" aria-label={t("work.previousProject")} disabled={step === 0}
                onClick={() => advance(-1)}>
                <IconArrowRight size={18} />
              </button>
              <span className="gallery-orbit__count">{numberLabel(step + 1)} / {numberLabel(entries.length)}</span>
              <button type="button" aria-label={t("work.nextProject")} disabled={step === lastIndex}
                onClick={() => advance(1)}>
                <IconArrowRight size={18} />
              </button>
            </div>
          )}
        </div>
        <a className="gallery-orbit__exit" href="#about">{t("work.orbitExit")} <IconArrowRight size={15} /></a>
      </div>
    </div>
  );
}
