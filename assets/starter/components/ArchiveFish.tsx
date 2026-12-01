"use client";

import { useEffect, useRef } from "react";
import { makeLightFish } from "@/lib/lightFish";

export function ArchiveFish() {
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = surface.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let schools: ReturnType<typeof makeLightFish>[] | undefined;
    let visible = false;
    let frame = 0;
    let lastDraw = -Infinity;
    let width = 0;
    let height = 0;

    function paint(now: number) {
      if (!canvas || !ctx) return;
      if (width && height && now - lastDraw >= 15.5) {
        const scale = Math.min(window.devicePixelRatio || 1, 1.15, 1400 / width, 900 / height);
        const w = Math.max(1, Math.round(width * scale));
        const h = Math.max(1, Math.round(height * scale));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.globalCompositeOperation = "screen";
        schools ??= [makeLightFish(2, 9), makeLightFish(2, 9)];
        const mobile = width < 700;
        const lane = w * (mobile ? .22 : .29);
        const size = Math.max(12 * scale, Math.min(w, h * 1.6) * .02);
        for (const side of [0, 1]) {
          const center = side ? (mobile ? .88 : .84) : (mobile ? .12 : .29);
          ctx.save();
          ctx.translate(w * center - lane / 2, h * (side ? .57 : .43));
          schools[side](ctx, lane, h * .76, now / 1000, side * 1.3, size, mobile ? 7 : 9);
          ctx.restore();
        }
        lastDraw = now;
      }
      frame = requestAnimationFrame(paint);
    }

    function sync() {
      if (visible && !document.hidden) {
        if (!frame) frame = requestAnimationFrame(paint);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }

    const size = new ResizeObserver(([entry]) => {
      ({ width, height } = entry.contentRect);
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    size.observe(canvas);
    intersection.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return <canvas ref={surface} className="gallery-orbit__fish" aria-hidden="true" />;
}
