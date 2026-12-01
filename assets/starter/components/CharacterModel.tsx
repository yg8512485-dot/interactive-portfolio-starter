"use client";

import { publicAsset } from "@/lib/publicAsset";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent, RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { HologramSurface } from "@/components/HologramSurface";
import type { WavePointer } from "@/components/HologramSurface";
import { desktopViewport } from "@/lib/useDesktopViewport";
import { useMotionPreference } from "@/lib/useMotionPreference";

import { site } from "@/data/site";

export type PortraitStatus = "loading" | "model" | "still" | "error";

function Portrait({ modelPath, compact, moving, pointer, onReady }: {
  modelPath: string;
  compact: boolean;
  moving: boolean;
  pointer: RefObject<WavePointer>;
  onReady: () => void;
}) {
  const { scene } = useGLTF(publicAsset(modelPath));
  const size = useThree((state) => state.size);
  const { mesh, center, height } = useMemo(() => {
    scene.updateMatrixWorld(true);
    const mesh = scene.getObjectByProperty("isMesh", true) as THREE.Mesh | undefined;
    if (!mesh) throw new Error("The portrait model has no surface.");
    const bounds = new THREE.Box3().setFromObject(scene);
    return { mesh, center: bounds.getCenter(new THREE.Vector3()), height: bounds.max.y - bounds.min.y };
  }, [scene]);
  const scale = 2.10 * Math.min(1, size.width / size.height * 1.4) / height;
  const notified = useRef(false);
  const paint = useRef(0);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    invalidate();
    return () => { cancelAnimationFrame(paint.current); paint.current = 0; };
  }, [invalidate]);
  const reportDraw = useCallback(() => {
    if (notified.current || paint.current) return;
    paint.current = requestAnimationFrame(() => {
      paint.current = 0;
      notified.current = true;
      onReady();
    });
  }, [onReady]);

  return (
    <group scale={scale} position-y={-0.035}>
      <group position={[-center.x, -center.y, -center.z]}>
        <HologramSurface compact={compact} mesh={mesh} moving={moving} pointer={pointer} onDraw={reportDraw} />
      </group>
    </group>
  );
}

// On phones invalidate only visible frames, leaving GPU time for touch scrolling and video.
function MobileFrameClock({ active }: { active: boolean }) {
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => invalidate(), 1000 / 30);
    return () => window.clearInterval(timer);
  }, [active, invalidate]);
  return null;
}

export function CharacterModel({ className = "", paused = false, onStatus }: {
  className?: string; paused?: boolean; onStatus: (status: PortraitStatus) => void;
}) {
  const [compact] = useState(() => !desktopViewport().matches);
  const reduce = useMotionPreference();
  const host = useRef<HTMLDivElement>(null);
  const pointer = useRef<WavePointer>({ x: 0, y: 0, movedAt: -Infinity });
  const [visible, setVisible] = useState(true);
  const onReady = useCallback(() => onStatus("model"), [onStatus]);
  const moving = !reduce && visible && !paused;
  const modelPath = (compact ? site.hero.mobileModel : undefined) || site.hero.model || site.hero.mobileModel;

  useEffect(() => {
    if (!host.current) return;
    let inView = true;
    const sync = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); });
    observer.observe(host.current);
    document.addEventListener("visibilitychange", sync);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, []);

  const disturb = (event: PointerEvent<HTMLDivElement>) => {
    if (!moving) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointer.current.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    pointer.current.y = 1 - (event.clientY - rect.top) / rect.height * 2;
    pointer.current.movedAt = performance.now();
  };

  if (!modelPath) return null;

  return (
    <div ref={host} className={`relative ${className}`} aria-hidden="true"
      onPointerDown={disturb} onPointerMove={disturb} onPointerLeave={() => { pointer.current.movedAt = -Infinity; }}>
      <Canvas className="!absolute inset-0" dpr={[1, compact ? 1.25 : 1.75]}
        camera={{ position: [0, 0, 3.8], fov: 33, near: 0.1, far: 15 }}
        gl={{ antialias: !compact, alpha: true, powerPreference: "high-performance" }}
        frameloop={moving && !compact ? "always" : "demand"}>
        {compact && <MobileFrameClock active={moving} />}
        <Suspense fallback={null}>
          <Portrait modelPath={modelPath} compact={compact} moving={moving} pointer={pointer} onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
  );
}
