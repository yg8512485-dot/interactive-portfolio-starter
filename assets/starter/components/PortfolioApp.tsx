"use client";

import { AnimatePresence } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CATEGORIES, getProject, projects } from "@/data/projects";
import { useMotionPreference } from "@/lib/useMotionPreference";
import { currentProjectFrame, playCoverFlight, visibleFrame } from "@/lib/coverFlight";
import { ChapterPassage } from "@/components/ChapterPassage";
import { SiteJourney } from "@/components/SiteJourney";
import { LanguageProvider, useLanguage } from "@/components/LanguageProvider";
import { Navbar } from "@/components/Navbar";
import type { PortraitStatus } from "@/components/CharacterModel";
import { Hero } from "@/components/Hero";
import { getArchiveEntries, getSelectedWorkEntries, WorkSection } from "@/components/WorkSection";
import type { Filter } from "@/components/WorkSection";
import type { ProjectOpenHandler } from "@/lib/coverFlight";
import { About } from "@/components/About";
import { Footer } from "@/components/Footer";
import { MouseGlow } from "@/components/MouseGlow";
import { Cursor } from "@/components/Cursor";
import { ProjectModal, ReelModal } from "@/components/ProjectModal";

export default function PortfolioApp() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

type WorkScope = Filter | "selected";

function readScope(value: unknown): WorkScope {
  return value === "selected" ? value : (CATEGORIES.find(({ id }) => id === value)?.id ?? "all");
}

function AppContent() {
  const { t } = useLanguage();
  const [portraitStatus, setPortraitStatus] = useState<PortraitStatus>("loading");
  const passage = useRef<((change: () => void) => void) | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const reduce = useMotionPreference();
  const spatial = !reduce;
  const origin = useRef<{ id: string; frame: HTMLElement; opening: DOMRect | null; cover: string } | null>(null);
  const cancelFlight = useRef<(() => void) | undefined>(undefined);
  const [openedProject, setOpenedProject] = useState<{
    id: string; scope: WorkScope; handoff: boolean; spatialEntry?: boolean;
  } | null>(null);
  const [reelOpen, setReelOpen] = useState(false);
  const activeProject = getProject(openedProject?.id);
  const scopedOrder = openedProject?.scope === "selected"
    ? getSelectedWorkEntries()
    : getArchiveEntries(openedProject?.scope ?? "all");
  const order = scopedOrder.length > 1 && scopedOrder.some(({ id }) => id === activeProject?.id)
    ? scopedOrder : projects;
  const projectIndex = order.findIndex(({ id }) => id === activeProject?.id);

  // Shareable deep links: /?project=my-slug
  useEffect(() => {
    const readUrl = () => {
      const id = new URLSearchParams(window.location.search).get("project");
      cancelFlight.current?.();
      if (!id) origin.current = null;
      setOpenedProject(id && getProject(id)
        ? { id, handoff: false, scope: readScope(window.history.state?.workScope) }
        : null);
    };
    readUrl();
    window.addEventListener("popstate", readUrl);
    return () => window.removeEventListener("popstate", readUrl);
  }, []);

  const showProject = useCallback((id: string, scope: WorkScope, spatialEntry = false) => {
    cancelFlight.current?.();
    setReelOpen(false);
    setOpenedProject({ id, scope, handoff: true, spatialEntry });
    const url = new URL(window.location.href);
    url.searchParams.set("project", id);
    window.history.pushState({ project: id, workScope: scope }, "", url.toString());
  }, []);

  const openFromCard = useCallback((id: string, scope: WorkScope, frame?: HTMLElement) => {
    const opening = spatial && frame ? visibleFrame(frame) : null;
    const cover = frame?.querySelector<HTMLImageElement>(".gallery-card__image")?.currentSrc || getProject(id)?.cover;
    origin.current = opening && frame && cover ? { id, frame, opening, cover } : null;
    showProject(id, scope, Boolean(origin.current));
  }, [showProject, spatial]);

  const openProject = useCallback<ProjectOpenHandler>((id, frame) => openFromCard(id, filter, frame), [filter, openFromCard]);
  const openSelected = useCallback<ProjectOpenHandler>((id, frame) => openFromCard(id, "selected", frame), [openFromCard]);
  const openWithCover = useCallback((id: string) => showProject(id, openedProject?.scope ?? "all"), [openedProject?.scope, showProject]);

  useLayoutEffect(() => {
    if (!spatial) {
      cancelFlight.current?.();
      return;
    }
    const entry = origin.current;
    if (!openedProject?.spatialEntry || openedProject.id !== entry?.id || !entry.opening) return;
    const frame = currentProjectFrame();
    const landing = frame && visibleFrame(frame);
    if (landing) cancelFlight.current = playCoverFlight(entry.opening, landing, entry.cover, "enter");
    entry.opening = null;
  }, [openedProject, spatial]);

  useEffect(() => {
    const cancel = () => cancelFlight.current?.();
    window.addEventListener("resize", cancel);
    return () => {
      window.removeEventListener("resize", cancel);
      cancel();
    };
  }, []);

  const closeProject = useCallback(() => {
    const moving = document.querySelector<HTMLElement>('.cover-flight[data-flight="enter"]');
    const movingBounds = spatial && moving ? visibleFrame(moving) : null;
    cancelFlight.current?.();
    const entry = origin.current;
    const frame = spatial && currentProjectFrame();
    if (entry && frame && entry.frame.isConnected) {
      const from = movingBounds ?? visibleFrame(frame);
      const to = visibleFrame(entry.frame);
      if (from && to && openedProject?.id === entry.id) {
        cancelFlight.current = playCoverFlight(from, to, entry.cover, "return");
      } else if (to) {
        entry.frame.animate([{ boxShadow: "inset 0 0 0 1px #e5aca1" }, { boxShadow: "inset 0 0 0 1px transparent" }], { duration: 650, delay: 280 });
      }
    }
    origin.current = null;
    setOpenedProject(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("project");
    window.history.replaceState({}, "", url.toString());
  }, [openedProject?.id, spatial]);

  const openReel = useCallback(() => {
    closeProject();
    setReelOpen(true);
  }, [closeProject]);

  return (
    <div className="portfolio-entry">
      <div className="portfolio-content">
        <a
          href="#selected-work"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-white focus:px-4 focus:py-2 focus:text-[13px] focus:text-ink"
        >
          {t("a11y.skip")}
        </a>

        <SiteJourney />
        <ChapterPassage handle={passage} paused={Boolean(activeProject) || reelOpen} />
        <MouseGlow />
        <Cursor />
        <Navbar />

        <main>
          <Hero
            onWatchReel={openReel}
            onPortraitStatus={setPortraitStatus}
            interactivePortrait={portraitStatus === "model"}
            backgroundPaused={Boolean(activeProject) || reelOpen}
          />
          <WorkSection
            filter={filter}
            onFilterChange={id => {
              if (passage.current) passage.current(() => setFilter(id));
              else setFilter(id);
            }}
            onOpen={openProject}
            onOpenSelected={openSelected}
          />
          <About />
        </main>

        <Footer />

        <AnimatePresence>
          {activeProject && (
            <ProjectModal
              key={activeProject.id}
              project={activeProject}
              position={projectIndex + 1}
              total={order.length}
              previousProject={order[(projectIndex + order.length - 1) % order.length] ?? null}
              nextProject={order[(projectIndex + 1) % order.length] ?? null}
              onClose={closeProject}
              onOpenProject={openWithCover}
              handoff={openedProject?.handoff}
              spatialEntry={openedProject?.spatialEntry}
            />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {reelOpen && <ReelModal key="reel" onClose={() => setReelOpen(false)} />}
        </AnimatePresence>
      </div>
    </div>
  );
}
