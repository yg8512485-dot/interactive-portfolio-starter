"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { projects } from "@/data/projects";
import { paintGallery, printHeight, printWidth, turn } from "@/lib/coverRibbon";
import { useMotionPreference } from "@/lib/useMotionPreference";
import { useLanguage } from "@/components/LanguageProvider";
import { Picture } from "@/components/Picture";
import { IconArrowRight } from "@/components/Icons";

const cruise = turn / 54;
type Drag = { id: number; startX: number; lastX: number; time: number; velocity: number; index: number; moved: boolean };

export function CoverRibbon() {
  const { t, pick } = useLanguage();
  const reduce = useMotionPreference();
  const [override, setOverride] = useState<boolean | null>(null);
  const playing = override ?? !reduce;
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const phase = useRef(0);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;
    const prints = Array.from(stage.querySelectorAll<HTMLElement>("[data-print]"));
    const step = turn / prints.length;
    let width = 0, height = 0, pinTop = 12, range = 0, progress = 0;
    let frame = 0, lastTime = 0, velocity = cruise;
    let visible = false, layoutDirty = true;
    let target: number | null = null;
    let drag: Drag | null = null;

    const draw = () => paintGallery(prints, phase.current, width, height, progress);
    const request = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
    };
    function tick(now: number) {
      frame = 0;
      // At phone widths the small covers do not need a full refresh-rate cruise.
      if (width < 1024 && !layoutDirty && playing && !drag && lastTime && now - lastTime < 32) {
        request();
        return;
      }
      const dt = lastTime ? Math.min(.06, (now - lastTime) / 1000) : 0;
      lastTime = now;
      if (layoutDirty) {
        progress = range > 0 ? Math.min(1, Math.max(0, (pinTop - track!.getBoundingClientRect().top) / range)) : 0;
        stage!.style.setProperty("--wall", String(progress));
        stage!.dataset.layout = progress >= .995 ? "wall" : progress <= .005 ? "ring" : "opening";
        if (progress >= .995) target = null;
        layoutDirty = false;
      }
      if (target !== null) {
        const remaining = target - phase.current;
        if (reduce || Math.abs(remaining) < .0006) {
          phase.current = target;
          target = null;
          velocity = 0;
        } else {
          phase.current += remaining * (1 - Math.exp(-9 * dt));
        }
      } else if (!drag && playing) {
        velocity += (cruise - velocity) * (1 - Math.exp(-3.8 * dt));
        phase.current = (phase.current + velocity * dt) % turn;
      }
      draw();
      if (target !== null || (playing && !drag)) request();
      else lastTime = 0;
    }
    const onScroll = () => { layoutDirty = true; request(); };
    const resize = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      pinTop = parseFloat(getComputedStyle(stage.parentElement!).top) || 0;
      range = track.clientHeight - (stage.parentElement?.offsetHeight ?? track.clientHeight);
      onScroll();
    };
    const release = () => {
      const id = drag?.id;
      drag = null;
      delete stage.dataset.dragging;
      if (id !== undefined && stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
      lastTime = 0;
    };
    const sync = () => {
      if (!visible || document.hidden) {
        release();
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        onScroll();
      }
    };
    const shortest = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta));
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0 || drag) return;
      const hit = (e.target as Element).closest<HTMLElement>("[data-print]");
      drag = {id:e.pointerId, startX:e.clientX, lastX:e.clientX, time:e.timeStamp, velocity:0, moved:false, index:hit ? Number(hit.dataset.print) : -1};
      target = null;
      velocity = 0;
      stage.setPointerCapture(e.pointerId);
      stage.dataset.dragging = "";
    };
    const move = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.moved && Math.abs(e.clientX - drag.startX) < 4) return;
      drag.moved = true;
      const delta = (e.clientX - drag.lastX) * 1.8 / width;
      const dt = Math.max(8, e.timeStamp - drag.time);
      const speed = Math.max(-3, Math.min(3, delta * 1000 / dt));
      drag.velocity = mixSpeed(drag.velocity, speed, dt);
      drag.lastX = e.clientX;
      drag.time = e.timeStamp;
      phase.current += delta;
      request();
    };
    const up = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (e.type === "pointerup") {
        if (!drag.moved && drag.index >= 0 && progress < .05) {
          target = phase.current + shortest(-drag.index * step - phase.current);
        } else if (playing && !reduce && e.timeStamp - drag.time < 100) {
          velocity = drag.velocity;
        }
      }
      release();
      request();
    };
    const blur = () => { release(); velocity = cruise; request(); };
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      const next = (target ?? phase.current) + (e.key === "ArrowRight" ? step : -step);
      if (progress >= .995) phase.current = next;
      else target = next;
      request();
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    const size = new ResizeObserver(resize);
    size.observe(track);
    size.observe(stage);
    resize();
    draw();
    observer.observe(stage);
    const listeners = new AbortController();
    const options = {signal: listeners.signal};
    stage.addEventListener("pointerdown", down, options);
    stage.addEventListener("pointermove", move, options);
    stage.addEventListener("pointerup", up, options);
    stage.addEventListener("pointercancel", up, options);
    stage.addEventListener("lostpointercapture", up, options);
    stage.addEventListener("keydown", key, options);
    window.addEventListener("scroll", onScroll, {...options, passive:true});
    window.addEventListener("blur", blur, options);
    document.addEventListener("visibilitychange", sync, options);
    return () => {
      listeners.abort();
      release();
      observer.disconnect();
      size.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [playing, reduce]);

  return (
    <div ref={trackRef} className="cover-ribbon">
      <div className="cover-ribbon__pin">
        <div className="cover-ribbon__heading">
          <h2>{t("work.coverLoop")}</h2>
          <div className="cover-ribbon__controls">
            <button type="button" onClick={() => setOverride(!playing)}
              aria-label={t(playing ? "work.pauseLoop" : "work.playLoop")}
              title={t(playing ? "work.pauseLoop" : "work.playLoop")}>
              <span aria-hidden="true" className={playing ? "cover-ribbon__pause" : "cover-ribbon__play"} />
            </button>
            <a href="#work-archive" className="cover-ribbon__archive-link">
              {pick({ zh: "查看全部作品", en: "View all projects" })}<IconArrowRight size={17} />
            </a>
          </div>
        </div>
        <p id="gallery-drag-hint" className="cover-ribbon__drag-hint">{t("work.rotateGallery")}</p>
        <div className="cover-ribbon__stage" ref={stageRef} role="group" tabIndex={0}
          aria-label={t("work.coverLoop")} aria-describedby="gallery-drag-hint" aria-keyshortcuts="ArrowLeft ArrowRight">
          <span className="cover-ribbon__lettering" lang="en" translate="no" aria-hidden="true">One side</span>
          {projects.map((project, index) => (
            <div className="cover-ribbon__print" data-print={index} aria-hidden="true" key={project.id}
              style={{width:printWidth, height:printHeight}}>
              <Picture src={project.cover} alt="" sizes="320px" draggable={false} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function mixSpeed(previous: number, next: number, elapsedMs: number) {
  return previous + (next - previous) * (1 - Math.exp(-elapsedMs / 40));
}
