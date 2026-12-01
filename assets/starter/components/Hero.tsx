"use client";

import { publicAsset } from "@/lib/publicAsset";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import { site } from "@/data/site";
import { useDesktopViewport } from "@/lib/useDesktopViewport";
import { useMotionPreference } from "@/lib/useMotionPreference";
import { useLanguage } from "@/components/LanguageProvider";
import type { PortraitStatus } from "@/components/CharacterModel";
import { Picture } from "@/components/Picture";
import {
  IconArrowDown,
  IconArrowRight,
  IconPause,
  IconPlay,
} from "@/components/Icons";
import styles from "./Hero.module.css";

const CharacterModel = dynamic(
  () => import("@/components/CharacterModel").then((module) => module.CharacterModel),
  { ssr: false },
);

class PortraitBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

interface HeroProps {
  onWatchReel: () => void;
  backgroundPaused?: boolean;
  onPortraitStatus: (status: PortraitStatus) => void;
  interactivePortrait: boolean;
}

/**
 * Split-screen hero: the configured 3D sculpture anchors the right side,
 * with an interactive holographic ripple. The left side carries the nameplate,
 * role and primary CTAs.
 */
export function Hero({ onWatchReel, backgroundPaused = false, onPortraitStatus, interactivePortrait }: HeroProps) {
  const { lang, t, pick } = useLanguage();
  const reduce = useMotionPreference();
  const desktop = useDesktopViewport();
  const lines = site.hero.titleLines[lang];
  const backgroundCover = site.hero.backgroundCover ?? site.hero.cover;
  const hasModel = Boolean(site.hero.model || site.hero.mobileModel);

  const bgRef = useRef<HTMLVideoElement>(null);
  const [bgFailed, setBgFailed] = useState(false);
  const [bgPlaying, setBgPlaying] = useState(true);
  const [videoAllowed, setVideoAllowed] = useState(false);

  useEffect(() => {
    if (reduce || !site.hero.video || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const start = () => setVideoAllowed(true);
    const idle = window.requestIdleCallback;
    if (typeof idle === "function") {
      const handle = idle(start, { timeout: 1800 });
      return () => window.cancelIdleCallback?.(handle);
    }
    const timer = window.setTimeout(start, 1200);
    return () => window.clearTimeout(timer);
  }, [reduce]);

  const showVideo = Boolean(site.hero.video) && !bgFailed && !reduce && videoAllowed;

  useEffect(() => {
    const video = bgRef.current;
    if (!video || !showVideo) return;
    let inView = true;
    const sync = () => {
      if (backgroundPaused || !bgPlaying || !inView || document.hidden) video.pause();
      else video.play().catch(() => setBgPlaying(false));
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .05;
      sync();
    }, { threshold: 0.05 });
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, [backgroundPaused, bgPlaying, showVideo]);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const springX = useSpring(mx, { stiffness: 58, damping: 25 });
  const springY = useSpring(my, { stiffness: 58, damping: 25 });
  const farX = useTransform(springX, (value) => value * (desktop ? -12 : -8));
  const farY = useTransform(springY, (value) => value * -8);
  const lightX = useTransform(springX, (value) => value * 34);
  const lightY = useTransform(springY, (value) => value * 25);

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (reduce) return;
    mx.set(event.clientX / window.innerWidth * 2 - 1);
    my.set(event.clientY / window.innerHeight * 2 - 1);
  };
  const resetPointer = () => {
    mx.set(0);
    my.set(0);
  };

  const togglePlay = () => {
    const video = bgRef.current;
    if (!video) return;
    if (bgPlaying) {
      video.pause();
      setBgPlaying(false);
    } else {
      video.play().then(() => setBgPlaying(true)).catch(() => setBgPlaying(false));
    }
  };

  return (
    <section
      id="top"
      data-scene="top"
      onPointerMove={onPointerMove}
      onPointerLeave={resetPointer}
      onPointerCancel={resetPointer}
      className={`grain relative min-h-[100svh] overflow-hidden bg-ink ${styles.hero}`}
    >
      {/* Background layer: dimmed, behind everything, with parallax. */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          className="hero-depth__far absolute -inset-[5%]"
          style={reduce ? undefined : { x: farX, y: farY }}
        >
          <Picture
            src={backgroundCover}
            alt=""
            priority
            decoding="async"
            className="hero-background-media h-full w-full object-cover"
          />
          {showVideo && (
            <video
              ref={bgRef}
              className="hero-background-media absolute inset-0 h-full w-full object-cover"
              src={publicAsset(site.hero.video)}
              poster={publicAsset(backgroundCover)}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              onError={() => setBgFailed(true)}
            />
          )}
        </motion.div>
        <div className="hero-vignette absolute inset-0" />
        <motion.div className="hero-depth__light" style={!reduce ? { x: lightX, y: lightY } : undefined} />
        <div className="hero-depth__threshold" />
      </div>

      {/* Foreground */}
      <div className="shell relative z-10 flex min-h-[100svh] flex-col">
        {/* Top meta bar */}
        <div className="flex items-start justify-between gap-8 border-b border-white/[0.09] pb-3 pt-[76px] sm:pb-5 sm:pt-[110px] md:pt-[136px]">
          <p className="text-[11px] font-medium tracking-[0.1em] text-white/60">{site.hero.eyebrow}</p>
          <p className="hidden text-right text-[11px] font-medium tracking-[0.1em] text-white/50 sm:block">
            {site.hero.meta}
          </p>
        </div>

        {/* Main split layout */}
        <div className="grid flex-1 grid-cols-1 items-center gap-4 py-5 sm:gap-8 sm:py-10 lg:grid-cols-12 lg:gap-6 lg:py-0">
          {/* Left: nameplate + copy */}
          <div className="hero-depth__title order-2 lg:order-1 lg:col-span-5 xl:col-span-5">
            <p className="text-xs font-medium tracking-[0.11em] text-white/60">
              {lang === "zh" ? "作品集" : "SELECTED PORTFOLIO"}
            </p>

            <h1 className="serif-display mt-3 text-[clamp(3rem,8.5vw,7.5rem)] uppercase leading-[0.92] text-white sm:mt-5">
              {lines.map((line, i) => (
                <span
                  key={`${lang}-${i}`}
                  className={`block pb-[0.04em] ${lang === "zh" ? "[clip-path:inset(-100%_0_0)]" : "overflow-hidden"}`}
                >
                  <span className={`block ${styles.nameLine}`} style={{ animationDelay: `${0.12 * i}s` }}>
                    {line}
                  </span>
                </span>
              ))}
            </h1>

            <p className="mt-2 text-[clamp(0.875rem,1.4vw,1.1rem)] font-medium tracking-[0.04em] text-white/80 sm:mt-5">
              {pick(site.about.role ?? { zh: "三维设计师 / 动画创作者", en: "3D DESIGNER / ANIMATION CREATOR" })}
            </p>

            <p className="mt-3 max-w-[44ch] text-[13px] leading-relaxed text-white/70 sm:mt-6 md:text-sm">
              {pick(site.hero.intro ?? site.seo.description)}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2 sm:mt-9 sm:gap-3">
              <a href="#selected-work" className={`btn-solid group ${styles.action}`}>
                {t("hero.ctaWork")}
                <IconArrowRight
                  size={15}
                  className="transition-transform duration-500 group-hover:translate-x-1"
                />
              </a>
              {site.hero.reel && (
                <button type="button" onClick={onWatchReel} className={`btn-line ${styles.action}`}>
                  <IconPlay size={13} />
                  {t("hero.ctaReel")}
                </button>
              )}
            </div>
            {interactivePortrait && !reduce && (
              <p className="mt-3 text-xs leading-relaxed text-white/60">
                {pick({ zh: "移动指针，扰动雕塑上的光点。", en: "Move over the sculpture to disturb its particles." })}
              </p>
            )}
          </div>

          {/* Right: 3D character */}
          <div className="order-1 lg:order-2 lg:col-span-7 xl:col-span-7">
            <div
              aria-hidden="true"
              className="hero-depth__character relative mx-auto aspect-[4/5] w-full max-w-[min(100%,clamp(7rem,22svh,16rem))] sm:max-w-[min(100%,32svh)] lg:aspect-auto lg:h-[min(78vh,760px)] lg:max-w-none"
            >
              {site.hero.portraitPoster && <img
                src={publicAsset(site.hero.portraitPoster)}
                alt=""
                fetchPriority="high"
                decoding="async"
                className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${styles.portraitLayer} ${interactivePortrait ? "opacity-0" : "opacity-100"}`}
              />}
              {hasModel && <div className={`absolute inset-0 ${styles.portraitLayer} ${interactivePortrait ? "opacity-100" : "pointer-events-none opacity-0"}`}>
                <PortraitBoundary onError={() => onPortraitStatus("still")}>
                  <CharacterModel className="h-full w-full" paused={backgroundPaused} onStatus={onPortraitStatus} />
                </PortraitBoundary>
              </div>}

              {/* Decorative corner marks */}
              <span className="pointer-events-none absolute left-0 top-0 h-8 w-px bg-gradient-to-b from-white/40 to-transparent" />
              <span className="pointer-events-none absolute left-0 top-0 h-px w-8 bg-gradient-to-r from-white/40 to-transparent" />
              <span className="pointer-events-none absolute bottom-0 right-0 h-8 w-px bg-gradient-to-t from-white/40 to-transparent" />
              <span className="pointer-events-none absolute bottom-0 right-0 h-px w-8 bg-gradient-to-l from-white/40 to-transparent" />
            </div>
          </div>
        </div>

        {/* Bottom action bar */}
        <motion.div
          className="flex items-center justify-between gap-5 border-t border-white/[0.09] pb-6 pt-4 sm:pb-10 sm:pt-8 md:items-end"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.95 }}
        >
          <a href="#work" className="group flex items-center gap-4">
            <span className="relative block h-8 w-px overflow-hidden bg-white/15">
              <motion.span
                className="absolute inset-x-0 top-0 block h-full bg-white/70"
                animate={reduce ? undefined : { y: ["-100%", "100%"] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
              />
            </span>
            <span className="flex items-center gap-2 text-[11px] font-medium tracking-[0.09em] text-white/60 transition-colors group-hover:text-white">
              <IconArrowDown size={13} />
              {t("hero.scroll")}
            </span>
          </a>

          {showVideo && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label={bgPlaying ? t("hero.bgPause") : t("hero.bgPlay")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:bg-white hover:text-ink"
            >
              {bgPlaying ? <IconPause size={15} /> : <IconPlay size={15} />}
            </button>
          )}
        </motion.div>
      </div>
    </section>
  );
}
