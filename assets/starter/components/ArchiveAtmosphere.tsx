"use client";

import { useEffect, useRef, useState } from "react";
import type { MotionValue } from "framer-motion";
import { ArchiveAtmosphereFallback } from "@/components/ArchiveAtmosphereFallback";
import type { createArchiveHelix } from "@/lib/archiveHelix";

export function ArchiveAtmosphere({ orbit }: { orbit: MotionValue<number> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || fallback) return;
    let helix: ReturnType<typeof createArchiveHelix> = null;
    let visible = false;
    let pending = false;
    let stopped = false;
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastDraw = 0;
    let lastPhase = Number.NaN;

    const draw = (now: number) => {
      if (helix && width && height && now - lastDraw >= 1000 / 40) {
        const phase = orbit.get();
        helix.render(phase, now / 1000);
        if (Number.isNaN(lastPhase) || Math.abs(phase - lastPhase) >= 0.01) {
          canvas.dataset.phase = phase.toFixed(3);
          lastPhase = phase;
        }
        lastDraw = now;
      }
      frame = requestAnimationFrame(draw);
    };

    const sync = () => {
      const active = visible && !document.hidden && !stopped;
      if (!active && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      if (active && helix && !frame) frame = requestAnimationFrame(draw);
      if (!active || helix || pending) return;

      pending = true;
      void import("@/lib/archiveHelix").then(({ createArchiveHelix }) => {
        if (stopped) return;
        helix = createArchiveHelix(canvas);
        if (!helix) {
          setFallback(true);
          return;
        }
        canvas.dataset.renderer = "webgl";
        canvas.dataset.particles = "flowers";
        helix.resize(width, height);
        sync();
      }).catch(() => { if (!stopped) setFallback(true); });
    };

    const size = new ResizeObserver(([entry]) => {
      ({ width, height } = entry.contentRect);
      helix?.resize(width, height);
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const lostContext = () => setFallback(true);
    size.observe(canvas);
    intersection.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    canvas.addEventListener("webglcontextlost", lostContext);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      size.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("webglcontextlost", lostContext);
      helix?.dispose();
    };
  }, [fallback, orbit]);

  if (fallback) return <ArchiveAtmosphereFallback orbit={orbit} />;
  return <canvas ref={canvasRef} className="gallery-orbit__atmosphere" aria-hidden="true" />;
}
