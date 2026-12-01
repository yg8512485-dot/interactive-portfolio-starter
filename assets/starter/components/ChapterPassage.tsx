"use client";

import { useEffect, useRef, type RefObject } from "react";
import { makeChapterWater } from "@/lib/chapterWater";
import { useMotionPreference } from "@/lib/useMotionPreference";

type Change = () => void;
export type PassageHandle = RefObject<((change: Change) => void) | null>;
const boundaries = ["work", "work-archive", "about", "contact"];

export function ChapterPassage({ handle, paused }: { handle: PassageHandle; paused: boolean }) {
  const surface = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof makeChapterWater>>(null);
  const reduce = useMotionPreference();

  useEffect(() => {
    const canvas = surface.current;
    if (reduce || paused || !canvas) return;
    const anchors = boundaries.map(id => document.getElementById(id));
    const ribbon = document.querySelector(".cover-ribbon__pin");
    const prepare = () => (renderer.current ??= makeChapterWater(canvas));
    const idle = window.requestIdleCallback?.(prepare);
    let frame = 0, lastPaint = -Infinity, dirty = true;
    let progress = 0, chapter = -1;
    let galleryMask = "none";
    let galleryEdge = 0;
    let paintedScene = -1;
    let paintedEdge = 0;
    let pointerType = "";
    let wipe: { start: number; change?: Change } | null = null;
    const duration = 760;

    function schedule() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(update);
    }
    function measure() { dirty = true; schedule(); }

    function update(now: number) {
      frame = 0;
      if (!canvas || document.hidden) return;
      const height = window.innerHeight;
      if (dirty) {
        dirty = false;
        chapter = -1;
        let nearest = Infinity;
        anchors.forEach((anchor, index) => {
          if (!anchor?.getClientRects().length) return;
          const y = anchor.getBoundingClientRect().top / height;
          const distance = Math.abs(.5-y);
          if (distance >= .48 || distance >= nearest) return;
          nearest = distance;
          chapter = index;
          progress = (.98-y)/.96;
        });
        galleryMask = "none";
        if (ribbon && (chapter === 0 || chapter === 1)) {
          const rect = ribbon.getBoundingClientRect();
          const fade = Math.min(88, height * .1);
          galleryEdge = chapter === 0 ? rect.top : rect.bottom;
          galleryMask = chapter === 0
            ? `linear-gradient(black ${rect.top - fade}px, transparent ${rect.top}px)`
            : `linear-gradient(transparent ${rect.bottom}px, black ${rect.bottom + fade}px)`;
        }
      }
      let current = progress, scene = chapter;
      if (wipe) {
        current = Math.min(1, (now-wipe.start)/duration);
        scene = 4;
        if (current >= .5 && wipe.change) {
          const change = wipe.change;
          delete wipe.change;
          change();
        }
        if (current >= 1) { wipe = null; measure(); }
      }
      if (scene < 0) {
        renderer.current?.clearRipples();
        canvas.hidden = true;
        return;
      }
      if (now-lastPaint >= 15.5 || canvas.hidden) {
        const paint = prepare();
        if (!paint) { wipe?.change?.(); wipe=null; canvas.hidden=true; return; }
        paint.draw(window.innerWidth,height,current,scene,now/1000);
        canvas.style.maskImage = scene === 4 ? "none" : galleryMask;
        canvas.dataset.passage = boundaries[scene] ?? "category";
        canvas.hidden = false;
        paintedScene = ribbon ? scene : -1;
        paintedEdge = galleryEdge;
        lastPaint = now;
      }
      schedule();
    }

    function rememberPointer(event: PointerEvent) {
      pointerType = event.pointerType;
    }

    function ripple(event: MouseEvent) {
      const device = ("pointerType" in event && event.pointerType) || pointerType;
      if (device !== "mouse" || event.button !== 0 || !event.detail || canvas!.hidden || document.hidden) return;
      if ((paintedScene === 0 && event.clientY >= paintedEdge) ||
        (paintedScene === 1 && event.clientY <= paintedEdge)) return;
      renderer.current?.addRipple(event.clientX / window.innerWidth, event.clientY / window.innerHeight, performance.now() / 1000);
    }

    function visibility() {
      if (document.hidden) {
        cancelAnimationFrame(frame); frame=0;
        wipe?.change?.(); wipe=null;
        renderer.current?.clearRipples();
        canvas!.hidden=true;
      } else measure();
    }
    handle.current = change => {
      if (document.hidden) { change(); return; }
      // Repeated taps before the crest go directly to the last requested category.
      if (wipe?.change) wipe.change = change;
      else wipe = { start: performance.now(), change };
      schedule();
    };
    const resize = new ResizeObserver(measure);
    anchors.forEach(anchor=>{ if(anchor) resize.observe(anchor); });
    window.addEventListener("scroll", measure, { passive:true });
    window.addEventListener("resize", measure);
    window.addEventListener("pointerdown", rememberPointer, { passive: true, capture: true });
    window.addEventListener("click", ripple, { passive: true, capture: true });
    document.addEventListener("visibilitychange", visibility);
    measure();
    return () => {
      if (idle !== undefined) window.cancelIdleCallback(idle);
      handle.current=null;
      wipe?.change?.();
      cancelAnimationFrame(frame); resize.disconnect();
      window.removeEventListener("scroll",measure);
      window.removeEventListener("resize",measure);
      window.removeEventListener("pointerdown", rememberPointer, true);
      window.removeEventListener("click", ripple, true);
      document.removeEventListener("visibilitychange",visibility);
      renderer.current?.clearRipples();
      canvas.hidden=true;
    };
  },[handle,paused,reduce]);

  return <canvas ref={surface} className="chapter-passage" aria-hidden="true" hidden />;
}
