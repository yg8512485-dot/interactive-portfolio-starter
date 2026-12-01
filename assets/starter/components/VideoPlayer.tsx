"use client";

import { publicAsset } from "@/lib/publicAsset";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { mobileVideoSource } from "@/lib/media";
import { useDesktopViewport } from "@/lib/useDesktopViewport";
import {
  IconAlert,
  IconFilm,
  IconMaximize,
  IconMinimize,
  IconPause,
  IconPlay,
  IconReplay,
  IconVolume,
  IconVolumeX,
} from "@/components/Icons";

interface VideoPlayerProps {
  /** "/videos/xxx.mp4" or an external URL. Empty string renders a placeholder. */
  src: string;
  poster?: string;
  className?: string;
  /** Autoplay is only allowed while muted — used by the reel modal. */
  autoPlay?: boolean;
  /** Shows a small "placeholder clip" badge. */
  sample?: boolean;
  /** Preserve portrait framing in a viewport-height-capped player. */
  portrait?: boolean;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Custom video player — no external dependency.
 * Loads metadata only, starts muted, and exposes play / pause, seek,
 * volume, mute, fullscreen, keyboard shortcuts and a friendly failure state.
 */
export function VideoPlayer({
  src,
  poster,
  className = "",
  autoPlay = false,
  sample = false,
  portrait = false,
}: VideoPlayerProps) {
  const { t } = useLanguage();
  const desktop = useDesktopViewport();
  const playbackSrc = desktop ? src : mobileVideoSource(src);
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const volumeRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const [retryKey, setRetryKey] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  /** True while the browser is fetching more data — on first load or after a seek. */
  const [buffering, setBuffering] = useState(false);
  const [current, setCurrent] = useState(0);
  const [playRequested, setPlayRequested] = useState(false);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [fullscreen, setFullscreen] = useState(false);
  const waitingForTap = !desktop && !autoPlay && !playRequested;

  // Reset state whenever the source changes.
  useEffect(() => {
    setReady(false);
    setFailed(false);
    setPlaying(false);
    setBuffering(false);
    setPlayRequested(false);
    setCurrent(0);
    setDuration(0);
  }, [playbackSrc, retryKey]);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || failed) return;
    if (video.paused) {
      setPlayRequested(true);
      video.play().catch(() => setPlaying(false));
    } else {
      video.pause();
    }
  }, [failed]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    const next = !muted;
    if (video) {
      video.muted = next;
      if (!next && volume === 0) {
        video.volume = 0.8;
        setVolume(0.8);
      }
    }
    setMuted(next);
  }, [muted, volume]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (event.key === " " || event.key.toLowerCase() === "k") {
        event.preventDefault();
        togglePlay();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        const v = videoRef.current;
        if (v) v.currentTime = Math.min(v.duration || 0, v.currentTime + 5);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        const v = videoRef.current;
        if (v) v.currentTime = Math.max(0, v.currentTime - 5);
      } else if (event.key.toLowerCase() === "m") {
        event.preventDefault();
        toggleMute();
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [togglePlay, toggleMute]);

  const toggleFullscreen = async () => {
    const el = wrapRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        const nativeVideo = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
        nativeVideo?.webkitEnterFullscreen?.();
      }
    } catch {
      // iPhone Safari uses the native media fullscreen API.
      const nativeVideo = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
      nativeVideo?.webkitEnterFullscreen?.();
    }
  };

  const seekTo = (clientX: number) => {
    const bar = progressRef.current;
    const video = videoRef.current;
    if (!bar || !video || !Number.isFinite(video.duration)) return;
    const rect = bar.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / rect.width);
    video.currentTime = ratio * video.duration;
    setCurrent(video.currentTime);
  };

  const onProgressDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    seekTo(e.clientX);
  };
  const onProgressMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) seekTo(e.clientX);
  };
  const onProgressUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const setVolumeAt = (clientX: number) => {
    const bar = volumeRef.current;
    const video = videoRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const value = clamp((clientX - rect.left) / rect.width);
    setVolume(value);
    setMuted(value === 0);
    if (video) {
      video.volume = value;
      video.muted = value === 0;
    }
  };

  const onVolumeDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setVolumeAt(e.clientX);
  };
  const onVolumeMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) setVolumeAt(e.clientX);
  };

  const pct = duration > 0 ? clamp(current / duration) * 100 : 0;

  /* ---------- No source ---------- */
  if (!src) {
    return (
      <div
        className={`relative flex aspect-video w-full flex-col items-center justify-center gap-4 border border-line bg-surface px-8 text-center ${className}`}
      >
        <IconFilm size={30} className="text-muted-2" />
        <p className="max-w-md text-sm leading-relaxed text-muted">{t("player.empty")}</p>
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      tabIndex={0}
      role="region"
      aria-label={t("modal.media")}
      className={`group/player relative mx-auto w-full overflow-hidden bg-black outline-none ${className}`}
      style={{ aspectRatio: fullscreen ? "auto" : portrait ? "9 / 16" : "16 / 9", width: portrait && !fullscreen ? "min(100%, 42svh)" : "100%" }}
    >
      <video
        key={`${playbackSrc}-${retryKey}`}
        ref={videoRef}
        src={publicAsset(playbackSrc)}
        poster={poster ? publicAsset(poster) : undefined}
        playsInline
        preload={waitingForTap ? "none" : "metadata"}
        autoPlay={autoPlay}
        muted={muted}
        onLoadedMetadata={(e) => {
          setReady(true);
          setDuration(e.currentTarget.duration || 0);
        }}
        onCanPlay={() => {
          setReady(true);
          setBuffering(false);
        }}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onSeeking={() => setBuffering(true)}
        onSeeked={() => setBuffering(false)}
        onTimeUpdate={(e) => {
          if (!draggingRef.current) setCurrent(e.currentTarget.currentTime);
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onVolumeChange={(e) => {
          setMuted(e.currentTarget.muted);
          setVolume(e.currentTarget.volume);
        }}
        onError={() => {
          setFailed(true);
          setReady(false);
          setPlaying(false);
        }}
        onClick={togglePlay}
        className="h-full w-full cursor-pointer object-contain"
      />

      {sample && !failed && (
        <span className="label-caps pointer-events-none absolute right-4 top-4 z-20 rounded-sm border border-white/25 bg-ink/60 px-2.5 py-1.5 text-white/70 backdrop-blur-sm">
          {t("player.sample")}
        </span>
      )}

      {/* loading / re-buffering */}
      {!waitingForTap && (!ready || buffering) && !failed && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-ink/40">
          <span className="block h-6 w-6 animate-spin rounded-full border border-white/25 border-t-white" />
          <span className="eyebrow text-white/60">{t("player.loading")}</span>
        </div>
      )}

      {/* failure — clearly tells the user what to replace */}
      {failed && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-surface px-6 text-center">
          <IconAlert size={30} className="text-muted" />
          <div>
            <p className="label-caps text-white">{t("player.error")}</p>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-relaxed text-muted">
              {t("player.errorHint")}
            </p>
            <p className="mt-2 break-all font-mono text-[11px] text-muted-2">{playbackSrc}</p>
          </div>
          <button
            type="button"
            onClick={() => setRetryKey((k) => k + 1)}
            className="btn-line mt-1 !py-2.5"
          >
            <IconReplay size={14} />
            {t("player.retry")}
          </button>
        </div>
      )}

      {/* big centre play button */}
      {(ready || waitingForTap) && !failed && !playing && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={t("player.play")}
          className="absolute left-1/2 top-[45%] z-20 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-ink/35 text-white backdrop-blur-sm transition-all duration-500 hover:scale-105 hover:border-white hover:bg-white hover:text-ink sm:top-1/2 sm:h-[72px] sm:w-[72px] md:h-[84px] md:w-[84px]"
        >
          <IconPlay size={26} className="ml-1" />
        </button>
      )}

      {/* control bar */}
      {!failed && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4 pb-3 pt-12 md:px-6 md:pb-4"
          style={{
            background:
              "linear-gradient(0deg, rgba(8,9,11,0.94) 0%, rgba(8,9,11,0.55) 55%, rgba(8,9,11,0) 100%)",
          }}
        >
          <div
            ref={progressRef}
            onPointerDown={onProgressDown}
            onPointerMove={onProgressMove}
            onPointerUp={onProgressUp}
            onPointerCancel={onProgressUp}
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(current)}
            tabIndex={0}
            className="group/bar pointer-events-auto relative flex h-6 w-full cursor-pointer touch-none items-center"
          >
            <div className="relative h-[2px] w-full bg-white/25 transition-all group-hover/bar:h-[3px]">
              <div
                className="absolute inset-y-0 left-0 bg-white"
                style={{ width: `${pct}%` }}
              />
              <span
                className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0 transition-opacity group-hover/bar:opacity-100"
                style={{ left: `${pct}%` }}
              />
            </div>
          </div>

          <div className="pointer-events-auto mt-1 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? t("player.pause") : t("player.play")}
                className="flex h-11 w-11 items-center justify-center text-white transition-opacity hover:opacity-70 sm:h-8 sm:w-8"
              >
                {playing ? <IconPause size={18} /> : <IconPlay size={18} />}
              </button>
              <span className="font-mono text-[10px] tabular-nums text-white/80 md:text-[11px]">
                {formatTime(current)}
                <span className="mx-1.5 text-white/35">/</span>
                {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2.5 sm:flex">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? t("player.unmute") : t("player.mute")}
                  className="flex h-8 w-8 items-center justify-center text-white transition-opacity hover:opacity-70"
                >
                  {muted || volume === 0 ? (
                    <IconVolumeX size={17} />
                  ) : (
                    <IconVolume size={17} />
                  )}
                </button>
                <div
                  ref={volumeRef}
                  onPointerDown={onVolumeDown}
                  onPointerMove={onVolumeMove}
                  className="relative flex h-6 w-[64px] cursor-pointer touch-none items-center"
                  role="slider"
                  aria-label="Volume"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={muted ? 0 : Math.round(volume * 100)}
                  tabIndex={0}
                >
                  <div className="relative h-[2px] w-full bg-white/25">
                    <div
                      className="absolute inset-y-0 left-0 bg-white"
                      style={{ width: `${muted ? 0 : volume * 100}%` }}
                    />
                  </div>
                </div>
                <span className="label-caps w-8 text-white/45">
                  {muted ? "OFF" : `${Math.round(volume * 100)}`}
                </span>
              </div>

              {/* On phones only the mute toggle is shown */}
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? t("player.unmute") : t("player.mute")}
                className="flex h-11 w-11 items-center justify-center text-white transition-opacity hover:opacity-70 sm:hidden"
              >
                {muted ? <IconVolumeX size={17} /> : <IconVolume size={17} />}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={
                  fullscreen ? t("player.exitFullscreen") : t("player.fullscreen")
                }
                className="flex h-11 w-11 items-center justify-center text-white transition-opacity hover:opacity-70 sm:h-8 sm:w-8"
              >
                {fullscreen ? (
                  <IconMinimize size={17} />
                ) : (
                  <IconMaximize size={17} />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
