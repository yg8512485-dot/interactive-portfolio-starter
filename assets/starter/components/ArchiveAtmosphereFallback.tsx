"use client";

import { useEffect, useRef } from "react";
import type { MotionValue } from "framer-motion";

const TAU = Math.PI * 2;
const light = ["198,220,245", "162,191,230", "224,167,195", "252,215,186"];
const flowers = ["226,137,171", "167,139,217", "232,172,128", "226,201,106"];
const fraction = (number: number) => number - Math.floor(number);
const points = Array.from({ length: 230 }, (_, index) => ({
  height: index / 229,
  angle: fraction(index * 0.6180339) * TAU,
  distance: fraction(index * 0.4142135) ** 2,
  size: 0.5 + fraction(index * 0.7320508) * 2.5,
  color: flowers[index % flowers.length],
}));

export function ArchiveAtmosphereFallback({ orbit }: { orbit: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let frame = 0;
    let lastDraw = 0;
    let visible = false;
    let width = 0;
    let height = 0;

    const draw = (now: number) => {
      const center = width * 0.5;
      const radius = Math.min(width * 0.29, height * 0.65);
      const turn = -orbit.get() * 1.06 + now * 0.00019;
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "screen";

      for (let thread = 0; thread < 4; thread++) {
        const ink = light[thread];
        context.beginPath();
        for (let point = 0; point <= 64; point++) {
          const level = point / 64;
          const angle = level * TAU * 1.34 + turn + thread * 0.92;
          const flare = 0.31 + Math.sin(level * Math.PI) * 0.36;
          const x = center + Math.sin(angle) * radius * flare;
          const y = height * (level * 1.2 - 0.1) + Math.cos(angle) * height * 0.06;
          if (point === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.lineWidth = 1 + thread * 0.15;
        context.strokeStyle = `rgba(${ink},0.22)`;
        context.stroke();
        context.lineWidth = 6 + thread;
        context.strokeStyle = `rgba(${ink},0.035)`;
        context.stroke();
      }

      for (let shard = 0; shard < 27; shard++) {
        const level = shard / 26;
        const angle = level * TAU * 2.2 + turn + fraction(shard * 0.618) * 1.6;
        const depth = 0.54 + Math.cos(angle) * 0.46;
        const x = center + Math.sin(angle) * radius * 0.22;
        const y = height * (level * 1.16 - 0.08);
        const halfWidth = radius * (0.06 + fraction(shard * 0.414) * 0.16) * depth;
        const halfHeight = 4 + depth * 12;
        const ink = light[shard % light.length];
        const facet = context.createLinearGradient(x - halfWidth, y - halfHeight, x + halfWidth, y + halfHeight);
        facet.addColorStop(0, `rgba(${ink},0.02)`);
        facet.addColorStop(0.42, `rgba(${ink},${0.10 + depth * 0.24})`);
        facet.addColorStop(0.61, `rgba(${ink},0.03)`);
        facet.addColorStop(1, `rgba(${ink},${0.08 + depth * 0.22})`);
        context.beginPath();
        context.moveTo(x - halfWidth, y - halfHeight * 0.45);
        context.lineTo(x + halfWidth * 0.23, y - halfHeight);
        context.lineTo(x + halfWidth, y + halfHeight * 0.18);
        context.lineTo(x - halfWidth * 0.28, y + halfHeight);
        context.closePath();
        context.fillStyle = facet;
        context.fill();
      }

      // Faceted highlights and dust rotate with the cards around the same axis.
      for (const point of points) {
        const angle = point.angle + point.height * TAU * 2.15 + turn;
        const depth = 0.53 + Math.cos(angle) * 0.47;
        const x = center + Math.sin(angle) * radius * (0.32 + point.distance * 1.24);
        const y = height * (fraction(point.height - orbit.get() * 0.041) * 1.22 - 0.11) + depth * 30 - 15;
        const size = point.size * (0.35 + depth * 0.8);
        context.fillStyle = `rgba(${point.color},${0.08 + depth * 0.52})`;
        if (size < 1.7) {
          context.fillRect(x, y, size, size);
        } else {
          context.strokeStyle = `rgba(93,137,73,${depth * 0.65})`;
          context.lineWidth = 1;
          context.beginPath();
          context.moveTo(x - size * 0.5, y + size * 2.5);
          context.lineTo(x, y);
          context.lineTo(x + size, y + size);
          context.stroke();
          context.beginPath();
          for (let petal = 0; petal < 5; petal++) {
            const bearing = angle + petal * TAU / 5;
            const px = x + Math.cos(bearing) * size * 0.66;
            const py = y + Math.sin(bearing) * size * 0.66;
            context.moveTo(px + size * 0.48, py);
            context.arc(px, py, size * 0.48, 0, TAU);
          }
          context.fill();
        }
      }
      context.globalCompositeOperation = "source-over";
    };
    const run = (now: number) => {
      if (now - lastDraw >= 1000 / 30) {
        draw(now);
        lastDraw = now;
      }
      frame = requestAnimationFrame(run);
    };
    const sync = () => {
      const active = visible && !document.hidden;
      if (active && !frame) frame = requestAnimationFrame(run);
      if (active || !frame) return;
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const size = new ResizeObserver(([entry]) => {
      ({ width, height } = entry.contentRect);
      const ratio = Math.min(window.devicePixelRatio, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (visible) draw(performance.now());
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
  }, [orbit]);

  return <canvas ref={ref} className="gallery-orbit__atmosphere" data-renderer="canvas" data-particles="flowers" aria-hidden="true" />;
}
