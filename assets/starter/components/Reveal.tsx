"use client";

import { motion } from "framer-motion";
import { useMotionPreference } from "@/lib/useMotionPreference";
import type { ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
  /** Set false to replay the animation each time it enters the viewport. */
  once?: boolean;
}

/** Scroll-triggered, restrained fade + rise. Honours prefers-reduced-motion. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 26,
  duration = 0.8,
  once = true,
}: RevealProps) {
  const reduce = useMotionPreference();
  const shown = { opacity: 1, y: 0 };

  return (
    <motion.div
      className={className ? `motion-reveal ${className}` : "motion-reveal"}
      initial={{ opacity: 0, y }}
      animate={reduce ? shown : undefined}
      whileInView={reduce ? undefined : shown}
      viewport={{ once, margin: "-8% 0px -8% 0px" }}
      transition={{
        duration: reduce ? 0 : duration,
        delay: reduce ? 0 : delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
