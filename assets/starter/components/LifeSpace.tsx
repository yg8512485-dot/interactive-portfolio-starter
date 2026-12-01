"use client";

import { useEffect, useRef, useState } from "react";
import { lifePhotos as photos } from "@/data/life";
import { publicAsset } from "@/lib/publicAsset";
import { useLanguage } from "@/components/LanguageProvider";
import { startLifeScene } from "@/lib/lifeScene";
import { useMotionPreference } from "@/lib/useMotionPreference";

export function LifeSpace() {
  const { lang } = useLanguage();
  const zh = lang === "zh";
  const stage = useRef<HTMLDivElement>(null);
  const tunnel = useRef<ReturnType<typeof startLifeScene> | null>(null);
  const [index, setIndex] = useState(0);
  const [announcement, setAnnouncement] = useState<number | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [playback, setPlayback] = useState<boolean | null>(null);
  const reduced = useMotionPreference();
  const playing = playback ?? !reduced;
  const playLabel = playing ? (zh ? "暂停自动播放" : "Pause autoplay") : (zh ? "自动播放照片" : "Play automatically");

  function move(delta: number) {
    tunnel.current?.move(delta);
  }

  function close() {
    tunnel.current?.close();
    stage.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!stage.current) return;
    const scene = startLifeScene(stage.current, (next, manual) => {
      setIndex(next);
      if (manual) setAnnouncement(next);
    }, setInspecting);
    tunnel.current = scene;
    return () => {
      tunnel.current = null;
      scene.dispose();
    };
  }, []);

  useEffect(() => {
    tunnel.current?.setPlaying(playing);
  }, [playing]);

  if (!photos.length) return null;

  return (
    <div className="life-space" ref={stage} role="region" tabIndex={0}
      aria-label={zh ? "生活影像，横向拖拽、滚动或使用左右方向键浏览" : "Life photographs, drag or scroll horizontally, or use the arrow keys"}
      onKeyDown={e => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        } else if (e.key === "Escape" && inspecting) {
          e.preventDefault();
          close();
        }
      }}>
      <canvas className="life-stars" aria-hidden="true" />
      <canvas className="life-stars life-stars--glow" aria-hidden="true" />
      <div className="life-world">
        {photos.map((photo, i) => (
          <figure key={photo.id} className="life-card" data-wide={photo.wide || undefined}
            aria-hidden={i !== index}>
            <img src={publicAsset(photo.src)} alt={photo[lang]} loading="lazy" decoding="async" draggable={false} />
            <figcaption>{photo[lang]}</figcaption>
            <button type="button" className="life-card__hit" tabIndex={i === index ? 0 : -1}
              aria-label={zh ? `查看照片：${photo.zh}` : `View photograph: ${photo.en}`}
              onClick={event => tunnel.current?.inspect(i, event.detail === 0)} />
          </figure>
        ))}
      </div>
      {inspecting && (
        <button type="button" className="life-space__close" onClick={close}
          aria-label={zh ? "关闭照片" : "Close photograph"}>×</button>
      )}
      <div className="life-space__bar">
        <span className="life-space__label">{zh ? "生活影像" : "Life photographs"}</span>
        <div className="life-space__controls">
          <button type="button" aria-label={zh ? "上一张生活照" : "Previous photograph"} onClick={() => move(-1)}>←</button>
          <output aria-live="off" aria-label={photos[index][lang]}>{String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}</output>
          <button type="button" aria-label={zh ? "下一张生活照" : "Next photograph"} onClick={() => move(1)}>→</button>
          <button type="button" aria-label={playLabel} title={playLabel} onClick={() => setPlayback(!playing)}>
            <span aria-hidden="true" className={playing ? "life-space__pause" : "life-space__play"} />
          </button>
        </div>
      </div>
      <span role="status" className="sr-only">{announcement === null ? "" : photos[announcement][lang]}</span>
    </div>
  );
}
