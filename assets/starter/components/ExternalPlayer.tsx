"use client";

import { publicAsset } from "@/lib/publicAsset";
import { useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { IconArrowUpRight, IconPlay } from "@/components/Icons";
import { VideoPlayer } from "@/components/VideoPlayer";
import type { ExternalVideo } from "@/lib/types";

interface ExternalPlayerProps {
  video: ExternalVideo;
  poster?: string;
  className?: string;
}

/** Only use a documented platform embed; a share page is not an MP4. */
function embedUrl(video: ExternalVideo): string | null {
  try {
    const url = new URL(video.url);
    if (video.platform === "youtube") {
      const id = url.hostname === "youtu.be"
        ? url.pathname.slice(1)
        : url.searchParams.get("v") ?? url.pathname.match(/\/(?:shorts|embed)\/([\w-]+)/)?.[1];
      return id && /^[\w-]{11}$/.test(id)
        ? `https://www.youtube.com/embed/${id}?rel=0`
        : null;
    }
    if (video.platform === "instagram") {
      const match = url.pathname.match(/^\/(reel|p)\/([\w-]+)/);
      return match ? `https://www.instagram.com/${match[1]}/${match[2]}/embed/` : null;
    }
    if (video.platform === "bilibili") {
      const id = url.pathname.match(/\/video\/(BV[\w]+)/)?.[1];
      return id ? `https://player.bilibili.com/player.html?bvid=${id}&page=1` : null;
    }
  } catch { /* Keep the original post link available. */ }
  // Xiaohongshu share pages have no verified public iframe endpoint.
  return null;
}

const LABELS: Record<ExternalVideo["platform"], string> = {
  xiaohongshu: "小红书", instagram: "Instagram", youtube: "YouTube",
  douyin: "抖音", bilibili: "哔哩哔哩",
};

export function ExternalPlayer({ video, poster, className = "" }: ExternalPlayerProps) {
  const { lang } = useLanguage();
  const [activated, setActivated] = useState(false);
  const embed = embedUrl(video);
  if (video.file) {
    return <VideoPlayer src={video.file} poster={poster} />;
  }
  return (
    <div className={`relative mx-auto aspect-video w-full overflow-hidden bg-black ${className}`}>
      {poster && !activated && (
        <img src={publicAsset(poster)} alt="" className="absolute inset-0 h-full w-full object-contain opacity-35" />
      )}
      {activated && embed ? (
        <iframe
          src={embed}
          title={video.title?.[lang] ?? `${LABELS[video.platform]} video`}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="archive-label text-white/70">{LABELS[video.platform]}</p>
          {embed ? (
            <button type="button" onClick={() => setActivated(true)} className="btn-line">
              <IconPlay size={18} />
              {lang === "zh" ? "加载平台播放器" : "LOAD PLATFORM PLAYER"}
            </button>
          ) : (
            <a href={video.url} target="_blank" rel="noopener noreferrer" className="btn-line">
              {lang === "zh" ? "查看原始发布" : "WATCH ORIGINAL POST"}
              <IconArrowUpRight size={16} />
            </a>
          )}
          <p className="max-w-md text-[12px] leading-relaxed text-white/60">
            {lang === "zh"
              ? embed ? "由原平台提供播放；如需登录或无法加载，请打开原始发布。" : "尚未取得可用的站内视频文件。原平台可能要求登录。"
              : embed ? "Playback is provided by the original platform. If login is required, open the original post." : "An in-site video file is not available yet. The original platform may require login."}
          </p>
        </div>
      )}
      {(activated || embed) && (
        <a href={video.url} target="_blank" rel="noopener noreferrer" className="label-caps absolute bottom-4 right-4 z-30 flex items-center gap-2 border border-white/25 bg-ink/85 px-3 py-2 text-white/80 hover:text-white">
          {lang === "zh" ? "原始发布" : "ORIGINAL POST"} <IconArrowUpRight size={13} />
        </a>
      )}
    </div>
  );
}
