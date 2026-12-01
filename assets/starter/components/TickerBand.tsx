"use client";

import { Marquee } from "@/components/Marquee";
import { useLanguage } from "@/components/LanguageProvider";

const ROW_EN = ["3D ART", "ANIMATION", "AIGC FILM", "ENVIRONMENTS", "CHARACTER", "MOTION"];
const ROW_ZH = ["三维设计", "动画创作", "AI 影像", "场景构建", "角色叙事", "运动节奏"];

function Row({ words, outline = false }: { words: string[]; outline?: boolean }) {
  return (
    <div className="flex items-center">
      {words.map((word) => (
        <span key={word} className="flex items-center">
          <span
            className={`serif-display whitespace-nowrap px-6 text-[clamp(2.4rem,6.6vw,5.6rem)] uppercase leading-[1.1] md:px-9 ${
              outline ? "title-outline opacity-45" : "text-white/90"
            }`}
          >
            {word}
          </span>
          <span className="text-[clamp(0.8rem,1.6vw,1.2rem)] text-white/25">✦</span>
        </span>
      ))}
    </div>
  );
}

/**
 * Full-bleed kinetic band between the hero and the archive.
 *
 * Two counter-moving rows — one solid, one outlined — read as a film credit
 * roll rather than a decorative ticker. The strip pauses on hover so the words
 * stay legible if someone wants to read them.
 */
export function TickerBand() {
  const { lang } = useLanguage();
  const words = lang === "zh" ? ROW_ZH : ROW_EN;

  return (
    <section
      aria-label={lang === "zh" ? "创作方向" : "Fields of practice"}
      className="relative overflow-hidden border-y border-line bg-ink py-7 md:py-10"
    >
      <Marquee duration={52}>
        <Row words={words} />
      </Marquee>
      <div className="mt-2 md:mt-4">
        <Marquee duration={64} reverse>
          <Row words={[...words].reverse()} outline />
        </Marquee>
      </div>
    </section>
  );
}
