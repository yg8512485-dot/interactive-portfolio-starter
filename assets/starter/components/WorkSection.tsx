"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDesktopViewport } from "@/lib/useDesktopViewport";
import { CATEGORIES, getProject, projects, projectsByCategory, selectedWorkIds } from "@/data/projects";
import { useLanguage } from "@/components/LanguageProvider";
import { ArchiveOrbit, archiveProjectOffset } from "@/components/ArchiveOrbit";
import { CoverRibbon } from "@/components/CoverRibbon";
import { ProjectCard } from "@/components/ProjectCard";
import type { ProjectOpenHandler } from "@/lib/coverFlight";
import type { CategoryId, Project } from "@/lib/types";

export type Filter = CategoryId | "all";
type ArchiveView = "grid" | "orbit";

interface WorkSectionProps {
  filter: Filter;
  onFilterChange: (filter: Filter) => void;
  onOpen: ProjectOpenHandler;
  onOpenSelected?: ProjectOpenHandler;
}

const chapters = CATEGORIES.map((category) => {
  const entries = projectsByCategory(category.id);
  const lead = entries.find((project) => project.featured);
  const ordered = lead ? [lead, ...entries.filter((project) => project !== lead)] : entries;
  return { category, projects: ordered };
});

const selectedWork = selectedWorkIds
  .map(getProject)
  .filter((project): project is Project => Boolean(project));

export function getArchiveEntries(filter: Filter) {
  return chapters.find(({ category }) => category.id === filter)?.projects ?? projects;
}

export function getSelectedWorkEntries() {
  return selectedWork;
}

export function WorkSection({ filter, onFilterChange, onOpen, onOpenSelected = onOpen }: WorkSectionProps) {
  const { t, pick } = useLanguage();
  const desktop = useDesktopViewport();
  const [view, setView] = useState<ArchiveView>("orbit");
  const archiveRef = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<Filter, number>());
  const requestedFilter = useRef<{ id: Filter; index: number; menuOffset: number; restoreFocus: boolean } | null>(null);
  const requestedView = useRef<{ restoreFocus: boolean } | null>(null);
  const entries = getArchiveEntries(filter);
  const filters = [
    { id: "all" as const, label: t("work.all"), count: projects.length },
    ...chapters.map(({ category, projects: entries }) => ({
      id: category.id,
      label: pick(category.name),
      count: entries.length,
    })),
  ];

  useEffect(() => {
    if (desktop || window.location.hash !== "#work-archive") return;
    const archive = archiveRef.current;
    if (!archive) return;
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    const align = () => {
      const top = archive.getBoundingClientRect().top;
      if (!cancelled && window.location.hash === "#work-archive" && Math.abs(top) < window.innerHeight / 2) {
        archive.scrollIntoView({ block: "start", behavior: "instant" });
      }
    };
    const frame = requestAnimationFrame(align);
    // The selected-work heading above the gallery can change height after its fonts load.
    void document.fonts.ready.then(align);
    window.addEventListener("pointerdown", cancel, { once: true, passive: true });
    window.addEventListener("wheel", cancel, { once: true, passive: true });
    window.addEventListener("keydown", cancel, { once: true });
    return () => {
      cancel();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", cancel);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("keydown", cancel);
    };
  }, [desktop]);

  useLayoutEffect(() => {
    const archive = archiveRef.current;
    if (!archive) return;
    const changeView = requestedView.current;
    const changeFilter = requestedFilter.current?.id === filter ? requestedFilter.current : null;
    if (!changeView && !changeFilter) return;
    requestedView.current = null;
    if (view === "orbit") {
      const index = changeFilter?.index ?? positions.current.get(filter) ?? 0;
      window.scrollBy({
        top: archive.getBoundingClientRect().top + archiveProjectOffset(index),
        behavior: "instant",
      });
    } else if (changeView) {
      archive.scrollIntoView({ block: "start", behavior: "instant" });
    }
    if (changeView?.restoreFocus) {
      archive.querySelector<HTMLButtonElement>('.work-archive__views [aria-pressed="true"]')?.focus({ preventScroll: true });
    }
    if (!changeFilter) return;
    requestedFilter.current = null;
    const filters = archive.querySelector<HTMLElement>(".work-filters");
    if (filters) filters.scrollLeft = changeFilter.menuOffset;
    if (changeFilter.restoreFocus && !changeView) filters?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }, [filter, view]);

  const selectFilter = (id: Filter, button: HTMLButtonElement) => {
    if (id === filter && !requestedFilter.current) return;
    if (id === filter) {
      requestedFilter.current = null;
      onFilterChange(id);
      return;
    }
    requestedFilter.current = {
      id,
      index: positions.current.get(id) ?? 0,
      menuOffset: button.parentElement?.scrollLeft ?? 0,
      restoreFocus: button.matches(":focus-visible"),
    };
    onFilterChange(id);
  };

  const selectView = (next: ArchiveView, button: HTMLButtonElement) => {
    if (next === view) return;
    requestedView.current = { restoreFocus: button.matches(":focus-visible") };
    setView(next);
  };

  const menu = (
    <div className="work-archive__menu">
      <div className="work-archive__heading">
        <h2 id="work-archive-title" className="serif-display">{t("work.archive")}</h2>
        <div className="work-archive__views" role="group" aria-label={pick({ zh: "作品浏览方式", en: "Project view" })}>
          <button type="button" onClick={(event) => selectView("grid", event.currentTarget)} aria-pressed={view === "grid"}>
            {pick({ zh: "网格", en: "Grid" })}
          </button>
          <button type="button" onClick={(event) => selectView("orbit", event.currentTarget)} aria-pressed={view === "orbit"}>
            {pick({ zh: "螺旋", en: "Spiral" })}
          </button>
        </div>
      </div>
      <p className="sr-only" role="status">{entries.length} {t("work.count")}</p>
      <div className="work-filters" role="group" aria-label={t("work.categories")}>
        {filters.map(({ id, label, count }) => (
          <button key={id} type="button" onClick={(event) => selectFilter(id, event.currentTarget)} aria-pressed={filter === id}>
            {label}<span>{count}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <section id="work" className="work-gallery" data-scene="work">
      <div className="shell">
        <section id="selected-work" className="selected-work" aria-labelledby="selected-work-title">
          <h2 id="selected-work-title" className="serif-display">{t("work.title")}</h2>
          <ul className="selected-work__grid">
            {selectedWork.map((project) => (
              <li data-project={project.id} key={project.id}>
                <ProjectCard project={project} listing="selected" onOpen={onOpenSelected} />
              </li>
            ))}
          </ul>
        </section>
        <CoverRibbon />
      </div>

      <div id="work-archive" className="work-archive" data-view={view} ref={archiveRef}>
        {view === "orbit" && entries.length ? (
          <ArchiveOrbit
            key={filter}
            entries={entries}
            menu={menu}
            initialIndex={positions.current.get(filter) ?? 0}
            onIndexChange={(index) => positions.current.set(filter, index)}
            onOpen={onOpen}
          />
        ) : (
          <div className="work-archive__index">
            {menu}
            {entries.length ? (
              <ul className="work-archive__grid" aria-labelledby="work-archive-title">
                {entries.map((project) => (
                  <li data-project={project.id} key={project.id}>
                    <ProjectCard project={project} listing="archive" onOpen={onOpen} />
                  </li>
                ))}
              </ul>
            ) : <p className="work-archive__empty">{t("work.empty")}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
