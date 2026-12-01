"use client";

import { useEffect } from "react";
import { useMotionPreference } from "@/lib/useMotionPreference";

const scenes = ["top", "work", "about", "contact"];
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function SiteJourney() {
  const reduce = useMotionPreference();

  useEffect(() => {
    if (reduce) return;
    const sections = scenes.map((id) => document.getElementById(id)).filter((section) => section !== null);
    const contactDetails = document.querySelector<HTMLElement>("#contact .contact-details");
    let frame = 0;

    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      const bounds = sections.map((section) => section.getBoundingClientRect());
      const detailsBottom = contactDetails?.getBoundingClientRect().bottom;
      sections.forEach((section, index) => {
        const { top, height: sectionHeight } = bounds[index];
        const span = Math.min(height * 0.66, Math.max(160, sectionHeight * 0.62));
        const entering = clamp((height * 0.92 - top) / span);
        const leaving = clamp(-top / Math.max(height, sectionHeight));
        section.style.setProperty("--scene-entry", entering.toFixed(3));
        section.style.setProperty("--scene-exit", leaving.toFixed(3));
        if (section.id === "contact" && detailsBottom !== undefined) {
          // The last utility row must clear the scan cards before they travel across it.
          const start = Math.max(0, detailsBottom - top - height * 0.2);
          const end = (sectionHeight - height) * 0.88;
          const t = clamp((-top - start) / Math.max(1, end - start));
          section.style.setProperty("--contact-zoom", (t * t * (3 - 2 * t)).toFixed(4));
        }
      });
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    const observer = new ResizeObserver(schedule);
    sections.forEach((section) => observer.observe(section));
    if (contactDetails) observer.observe(contactDetails);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.cancelAnimationFrame(frame);
      sections.forEach((section) => {
        section.style.removeProperty("--scene-entry");
        section.style.removeProperty("--scene-exit");
        if (section.id === "contact") section.style.removeProperty("--contact-zoom");
      });
    };
  }, [reduce]);

  return null;
}
