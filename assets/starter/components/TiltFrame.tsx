"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";

interface TiltFrameProps {
  children: ReactNode;
  className?: string;
  /** Maximum rotation in degrees at the far edge of the element. */
  intensity?: number;
  /** How far the plate lifts toward the viewer, in px. */
  lift?: number;
}

/**
 * Pointer-reactive plate tilt.
 *
 * The rotation is driven by two springs so the plate settles rather than
 * snapping, and the whole thing is disabled under `prefers-reduced-motion`.
 * Values are intentionally small — this is meant to read as a print mounted at
 * a slight angle, not a 3D product shot.
 */
export function TiltFrame({ children, className = "", intensity = 3.2, lift = 10 }: TiltFrameProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const px = useMotionValue(0);
  const py = useMotionValue(0);

  const springConfig = { stiffness: 120, damping: 18, mass: 0.6 };
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [intensity, -intensity]), springConfig);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-intensity, intensity]), springConfig);
  const translateZ = useSpring(0, springConfig);

  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduce || event.pointerType !== "mouse") return;
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    px.set((event.clientX - box.left) / box.width - 0.5);
    py.set((event.clientY - box.top) / box.height - 0.5);
  };

  const onEnter = () => {
    if (reduce) return;
    translateZ.set(lift);
  };

  const reset = () => {
    px.set(0);
    py.set(0);
    translateZ.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerEnter={onEnter}
      onPointerLeave={reset}
      className={className}
      style={
        reduce
          ? undefined
          : {
              rotateX,
              rotateY,
              translateZ,
              transformPerspective: 1000,
              transformStyle: "preserve-3d",
            }
      }
    >
      {children}
    </motion.div>
  );
}
