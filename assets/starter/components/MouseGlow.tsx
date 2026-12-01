"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useState } from "react";

/** Very subtle pointer-following light. Desktop pointers only, disabled for reduced motion. */
export function MouseGlow() {
  const reduce = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const x = useMotionValue(-1000);
  const y = useMotionValue(-1000);
  const springX = useSpring(x, { stiffness: 55, damping: 22, mass: 0.7 });
  const springY = useSpring(y, { stiffness: 55, damping: 22, mass: 0.7 });

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    setEnabled(finePointer && !reduce);
  }, [reduce]);

  useEffect(() => {
    if (!enabled) return;
    const onMove = (event: PointerEvent) => {
      x.set(event.clientX);
      y.set(event.clientY);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [enabled, x, y]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[6] h-[520px] w-[520px] rounded-full"
      style={{
        x: springX,
        y: springY,
        marginLeft: -260,
        marginTop: -260,
        background:
          "radial-gradient(circle, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0.012) 38%, rgba(255,255,255,0) 70%)",
      }}
    />
  );
}
