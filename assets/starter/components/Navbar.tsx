"use client";

import { AnimatePresence, motion, useScroll } from "framer-motion";
import { useEffect, useState } from "react";
import { site } from "@/data/site";
import { DockCyclist } from "@/components/DockCyclist";
import { useLanguage } from "@/components/LanguageProvider";
import { IconArrowUpRight, IconClose, IconGlobe, IconMenu } from "@/components/Icons";

export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <div
      className={`label-caps flex items-center gap-2 ${className}`}
      role="group"
      aria-label={t("nav.language")}
    >
      <IconGlobe size={14} className="mr-1 text-muted-2" />
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`transition-colors duration-300 ${
          lang === "en" ? "text-white" : "text-muted-2 hover:text-white"
        }`}
      >
        EN
      </button>
      <span className="text-line">/</span>
      <button
        type="button"
        onClick={() => setLang("zh")}
        aria-pressed={lang === "zh"}
        className={`transition-colors duration-300 ${
          lang === "zh" ? "text-white" : "text-muted-2 hover:text-white"
        }`}
      >
        中
      </button>
    </div>
  );
}

const LINKS = [
  { href: "#work", key: "nav.work" as const },
  { href: "#about", key: "nav.about" as const },
  { href: "#contact", key: "nav.contact" as const },
];

export function Navbar() {
  const { t } = useLanguage();
  const { scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("#top");
  const [galleryActive, setGalleryActive] = useState(false);
  const light = !menuOpen && !galleryActive && (activeSection === "#work" || activeSection === "#about");

  useEffect(() => {
    const sections = LINKS.flatMap(({ href }) => {
      const element = document.getElementById(href.slice(1));
      return element ? [{ href, element }] : [];
    });
    const gallery = document.getElementById("work-archive");
    let frame: number | undefined;
    const update = () => {
      frame = undefined;
      setScrolled(window.scrollY > 24);
      const marker = window.matchMedia("(min-width: 768px)").matches ? 96 : 88;
      let current = "#top";
      for (const { href, element } of sections) {
        if (element.getBoundingClientRect().top <= marker) current = href;
      }
      setActiveSection(current);
      const galleryBounds = gallery?.getBoundingClientRect();
      setGalleryActive(current === "#work" && !!galleryBounds && galleryBounds.top <= marker && galleryBounds.bottom > marker);
    };
    const schedule = () => {
      if (frame === undefined) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame !== undefined) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (menuOpen) {
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setMenuOpen(false);
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
  }, [menuOpen]);

  return (
    <>
      {/* thin reading-progress line */}
      <motion.div
        aria-hidden="true"
        className="site-reading-progress fixed left-0 top-0 z-[80] h-px w-full origin-left bg-[#a76e40]"
        style={{ scaleX: scrollYProgress }}
      />

      <header
        data-surface={light ? "light" : "dark"}
        data-gallery={galleryActive && !menuOpen || undefined}
        data-chapter={activeSection.slice(1)}
        data-scrolled={scrolled || menuOpen || undefined}
        className={`site-header fixed inset-x-0 top-0 z-[70] border-b transition-colors duration-500 ease-expo ${
          scrolled || menuOpen
            ? "border-white/[0.10] bg-[#252e28]/95 backdrop-blur-xl"
            : "border-transparent bg-transparent"
        }`}
      >
        <DockCyclist progress={scrollYProgress} />
        <div className="shell flex h-[68px] items-center justify-between md:h-[76px]">
          {/* Brand */}
          <a
            href="#top"
            aria-current={activeSection === "#top" ? "location" : undefined}
            className="group flex items-center gap-3"
            aria-label={`${site.brandFull} — home`}
            onClick={() => setMenuOpen(false)}
          >
            <span className="site-brand font-display text-[12px] font-semibold tracking-[0.24em] md:text-[13px]">
              {site.brandFull}
            </span>
          </a>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-9 md:flex" aria-label="Primary">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                aria-current={activeSection === link.href ? "location" : undefined}
                className="site-nav-link label-caps link-underline"
              >
                {t(link.key)}
              </a>
            ))}
            <span className="h-3.5 w-px bg-line" aria-hidden="true" />
            <LangSwitch className="site-language" />
          </nav>

          {/* Mobile controls */}
          <div className="flex items-center gap-5 md:hidden">
            <LangSwitch className="site-language text-[10px]" />
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? t("nav.close") : t("nav.menu")}
              className="site-menu-button flex h-9 w-9 items-center justify-center"
            >
              {menuOpen ? <IconClose size={22} /> : <IconMenu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile full-screen menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[60] flex flex-col justify-center bg-ink px-7 pt-24 md:hidden"
          >
            <div className="fine-grid pointer-events-none absolute inset-0 opacity-70" />
            <nav className="relative flex flex-col" aria-label="Mobile">
              {LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="group flex items-center justify-between border-b border-line py-6"
                >
                  <span className="font-display text-[clamp(2.6rem,13vw,4.5rem)] font-semibold leading-none tracking-tightest text-white">
                    {t(link.key)}
                  </span>
                  <span className="flex items-center gap-3 text-muted-2 transition-colors group-hover:text-white">
                    <IconArrowUpRight size={20} />
                  </span>
                </a>
              ))}
            </nav>
            <p className="eyebrow relative mt-12">{site.hero.eyebrow}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
