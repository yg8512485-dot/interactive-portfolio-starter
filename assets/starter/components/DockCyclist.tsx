"use client";

import { motion, useMotionValueEvent, useTransform } from "framer-motion";
import type { MotionValue } from "framer-motion";
import { useState } from "react";
import { useMotionPreference } from "@/lib/useMotionPreference";

const PEDAL_TURNS = 22;

function legPath(phase: number) {
  const x = Math.cos(phase);
  const y = Math.sin(phase);
  const ankleX = 47 + 6 * x;
  const ankleY = 54 + 6 * y;
  return `M38 34 L${49 + 4 * x} ${42 + 4 * y} L${ankleX} ${ankleY} l4 1`;
}

function armPose(elbowX: number, elbowY: number, wristX: number, wristY: number, tilt: number, palm: number) {
  return {
    arm: `M55 22 L${elbowX} ${elbowY} L${wristX} ${wristY}`,
    sleeve: `M54 21 L${(54 + elbowX) / 2} ${(21 + elbowY) / 2}`,
    x: wristX,
    y: wristY,
    rotate: tilt,
    palm,
  };
}

const HANDLEBAR_POSE = armPose(62, 32, 71, 31, 0, 0);
const LIFT_POSE = armPose(66, 28, 77, 22, -24, 0.42);
const RAISED_POSE = armPose(70, 25, 83, 12, -24, 1);
const OUTWARD_POSE = armPose(70.5, 24, 86, 13, 27, 1);
const WAVE_POSES = [
  HANDLEBAR_POSE, LIFT_POSE, RAISED_POSE, OUTWARD_POSE, RAISED_POSE,
  OUTWARD_POSE, RAISED_POSE, LIFT_POSE, HANDLEBAR_POSE,
];
const WAVE_TRANSITION = {
  duration: 1.45,
  times: [0, 0.13, 0.26, 0.37, 0.48, 0.59, 0.7, 0.86, 1],
  ease: "easeInOut" as const,
};

function CyclistArm({ atFinish, reducedMotion }: { atFinish: boolean; reducedMotion: boolean }) {
  const waving = atFinish && !reducedMotion;
  const pose = atFinish && reducedMotion ? RAISED_POSE : HANDLEBAR_POSE;
  const transition = waving ? WAVE_TRANSITION : { duration: reducedMotion ? 0 : 0.18 };

  return (
    <>
      <path d="M55 23L61 33L71 31" stroke="#6baba0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <motion.path
        initial={false}
        animate={{ d: waving ? WAVE_POSES.map((pose) => pose.arm) : pose.arm }}
        transition={transition}
        stroke="#c4e7cf" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round"
      />
      <motion.path
        initial={false}
        animate={{ d: waving ? WAVE_POSES.map((pose) => pose.sleeve) : pose.sleeve }}
        transition={transition}
        stroke="#48637e" strokeWidth="6.3" strokeLinecap="round"
      />
      <path d="M69 31h3" stroke="#21232a" strokeWidth="3.4" strokeLinecap="round" />
      <motion.g
        className="dock-cyclist__wave-hand"
        initial={false}
        animate={waving ? {
          x: WAVE_POSES.map((pose) => pose.x),
          y: WAVE_POSES.map((pose) => pose.y),
          rotate: WAVE_POSES.map((pose) => pose.rotate),
          opacity: WAVE_POSES.map((pose) => pose.palm),
        } : { x: pose.x, y: pose.y, rotate: pose.rotate, opacity: pose.palm }}
        transition={transition}
        style={{ transformOrigin: "0px 0px" }}
      >
        <path d="M-2 1L-4.4-2A1.2 1.2 0 0 1-2.6-3.5L-1.4-2.4L-2.1-7A1 1 0 0 1-.2-7.3L.4-4.8L.4-8.3A.95.95 0 0 1 2.2-8.3L2.3-4.9L3-7A.9.9 0 0 1 4.6-6.4L4-3.1Q3.6 1.2 1.7 2.6Z" fill="#c1eed8" stroke="#39292d" strokeWidth="1" strokeLinejoin="round" />
      </motion.g>
    </>
  );
}

function Wheel({ x, rotation }: { x: number; rotation: MotionValue<number> }) {
  return (
    <g transform={`translate(${x} 55)`}>
      <circle r="13.8" fill="#14151a" fillOpacity=".32" stroke="#a5a2a1" strokeWidth="3.6" />
      <circle r="13.8" fill="none" stroke="#17171b" strokeWidth="2.5" />
      <motion.g className="dock-cyclist__wheel" style={{ rotate: rotation, transformOrigin: "0px 0px" }}>
        <path d="M0-12.2V12.2 M-10.6-6.1l21.2 12.2 M-10.6 6.1l21.2-12.2" stroke="#c3c0bb" strokeOpacity=".74" strokeWidth=".85" />
        <path d="M-9.4 8.4l-1-1.3" stroke="#f2d1aa" strokeWidth="1.55" strokeLinecap="round" />
      </motion.g>
      <circle r="1.7" fill="#b3b1ae" stroke="#17171b" strokeWidth=".9" />
    </g>
  );
}

export function DockCyclist({ progress }: { progress: MotionValue<number> }) {
  const reducedMotion = useMotionPreference();
  const [atFinish, setAtFinish] = useState(false);
  const travel = useTransform(progress, [0, 1], ["0%", "100%"]);
  const phase = useTransform(progress, (value) => reducedMotion ? 0.9 : 0.9 + value * Math.PI * 2 * PEDAL_TURNS);
  const nearLeg = useTransform(phase, legPath);
  const farLeg = useTransform(phase, (value) => legPath(value + Math.PI));
  const crankRotation = useTransform(phase, (value) => value * 180 / Math.PI);
  const wheelRotation = useTransform(progress, (value) => reducedMotion ? 0 : value * 360 * 11);

  useMotionValueEvent(progress, "change", (value) => {
    if (!atFinish && value < 0.99) return;
    const root = document.scrollingElement;
    if (!root) return;
    const scrollLimit = root.scrollHeight - root.clientHeight;
    const distanceToEnd = scrollLimit - root.scrollTop;
    if (!atFinish && scrollLimit > 0 && distanceToEnd <= 2) setAtFinish(true);
    // Trackpad bounce at the end shouldn't replay the greeting.
    if (atFinish && distanceToEnd > 32) setAtFinish(false);
  });

  return (
    <span className="dock-cyclist" aria-hidden="true">
      <motion.span className="dock-cyclist__trace" style={{ scaleX: progress }} />
      <motion.span className="dock-cyclist__travel" style={{ x: travel }}>
        <svg className="dock-cyclist__art" viewBox="0 0 100 73" fill="none" focusable="false">
          <ellipse cx="49" cy="69.8" rx="44" ry="2.2" fill="#100e14" fillOpacity=".63" />
          <Wheel x={21} rotation={wheelRotation} />
          <Wheel x={79} rotation={wheelRotation} />

          <motion.path className="dock-cyclist__far-leg" d={farLeg} stroke="#539688" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 55L36 37L47 54L21 55M36 37L66 34L47 54M66 34L79 55M36 37L33 32M66 34L66 30L72 29Q77 29 75 33L72 36" stroke="#a6a8b2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 55L36 37L47 54L21 55M36 37L66 34L47 54M66 34L79 55M36 37L33 32M66 34L66 30L72 29Q77 29 75 33L72 36" stroke="#181a21" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M29 32H39" stroke="#17171d" strokeWidth="3.5" strokeLinecap="round" />
          <g transform="translate(47 54)">
            <circle r="4.2" fill="#1d1e25" stroke="#a2a1a7" strokeWidth="1" />
            <motion.g style={{ rotate: crankRotation, transformOrigin: "0px 0px" }}>
              <path d="M-6 0H6 M-6-1v2 M6-1v2" stroke="#cac5bc" strokeWidth="1.65" strokeLinecap="round" />
            </motion.g>
          </g>
          <motion.path className="dock-cyclist__near-leg" d={nearLeg} stroke="#b6d9c7" strokeWidth="5.8" strokeLinecap="round" strokeLinejoin="round" />

          <path d="M34 29c4-3 11-2 15 3l3 8-8 4-5-6-6-1z" fill="#212538" stroke="#7b8297" strokeWidth="1.1" />
          <path d="M33 30c5-5 12-11 21-13 4-1 7 2 8 6l-12 6-10 7z" fill="#334961" stroke="#8c9aad" strokeWidth="1.3" />
          <path d="M37 30c5-4 11-8 16-10" stroke="#cfb99c" strokeOpacity=".74" strokeWidth="1.5" strokeLinecap="round" />
          <CyclistArm atFinish={atFinish} reducedMotion={reducedMotion} />

          <path d="M55 14Q55 6 61 4Q69 1 76 7L79 14L77 21Q66 28 58 22Z" fill="#d2e2d8" stroke="#25303a" strokeWidth="1.6"/>
          <path d="M62 12Q69 9 78 13L77 19Q68 22 62 19Z" fill="#122b36" stroke="#4e6966" strokeWidth="1"/>
          <path d="M67 15h6" stroke="#b3f4d5" strokeWidth="1.8" strokeLinecap="round"/>
          <path d="M57 10l-2-5 2-3" stroke="#b3f4d5" strokeWidth="1.6" strokeLinecap="round"/>
        </svg>
      </motion.span>
    </span>
  );
}
