"use client";

import { useEffect, useRef, useState } from "react";
import { categoryById } from "@/data/projects";
import { site } from "@/data/site";
import { useLanguage } from "@/components/LanguageProvider";
import { ModalShell } from "@/components/ModalShell";
import { ProjectChapterNav } from "@/components/ProjectChapterNav";
import type { ProjectChapter } from "@/components/ProjectChapterNav";
import { ProjectNext } from "@/components/ProjectNext";
import { VideoPlayer } from "@/components/VideoPlayer";
import { ExternalPlayer } from "@/components/ExternalPlayer";
import { Picture } from "@/components/Picture";
import { useDesktopViewport } from "@/lib/useDesktopViewport";
import { useMotionPreference } from "@/lib/useMotionPreference";
import { webpLarge } from "@/lib/media";
import { IconAlert } from "@/components/Icons";
import type { Project } from "@/lib/types";

interface ProjectModalProps {
  project: Project;
  position: number;
  total: number;
  previousProject: Project | null;
  nextProject: Project | null;
  onClose: () => void;
  onOpenProject: (id: string) => void;
  handoff?: boolean;
  spatialEntry?: boolean;
}

function SectionLabel({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px w-6 bg-white/35" />
      <span className="eyebrow text-white/60">{label}</span>
    </div>
  );
}

export function ProjectModal({ project, position, total, previousProject, nextProject,
  onClose, onOpenProject, handoff = false, spatialEntry = false }: ProjectModalProps) {
  const { t, pick } = useLanguage();
  const desktop = useDesktopViewport();
  const reduce = useMotionPreference();
  const [activeVideo, setActiveVideo] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const category = categoryById(project.category);

  useEffect(() => setActiveVideo(0), [project.id]);

  const src = project.videos[activeVideo]?.src ?? "";
  const poster = project.videos[activeVideo]?.poster ?? project.cover;
  const hasExternal = project.videos[activeVideo]?.external != null;
  const hasMedia = project.stillOnly || hasExternal || Boolean(src);
  const stills = project.images ?? [];
  const chapters: ProjectChapter[] = [
    ...(hasMedia ? [{ id: "media" as const, label: t(project.stillOnly ? "modal.cover" : "modal.media") }] : []),
    { id: "overview", label: t("modal.overview") },
    ...(stills.length > 0 ? [{ id: "stills" as const, label: t("modal.stills") }] : []),
    ...(nextProject ? [{ id: "next" as const, label: t("modal.next") }] : []),
  ];

  const coverEntrance = handoff && desktop && !reduce && (
    <div className="project-detail__arrival" aria-hidden="true">
      <Picture src={project.cover} alt="" sizes="(min-width: 1024px) 90vw, 1px" priority />
    </div>
  );

  return (
    <ModalShell
      onClose={onClose}
      label={pick(project.title)}
      maxWidth="max-w-[1420px]"
      scrollRef={scrollRef}
      className="project-detail"
      spatialEntry={spatialEntry}
      headerCloseRef={closeRef}
    >
      <ProjectChapterNav chapters={chapters} scrollRef={scrollRef} closeRef={closeRef}
        previous={previousProject ? pick(previousProject.title) : null}
        onPrevious={() => { if (previousProject) onOpenProject(previousProject.id); }} onClose={onClose} />

      <header className="project-detail__intro border-b border-line">
        <p className="project-detail__meta">
          <span>{String(position).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
          <span>{pick(category.name)}</span>
          {project.duration && <span>{project.duration}</span>}
        </p>
        <h2 className="serif-display">{pick(project.title)}</h2>
        {project.role && <p className="project-detail__role">{pick(project.role)}</p>}
        <p className="project-detail__summary">{pick(project.summary)}</p>
      </header>

      {/* Film or external player or stills-first */}
      {project.stillOnly ? (
        <div className="project-detail__media border-b border-line bg-black" data-project-chapter="media">
          {coverEntrance}
          <Picture
            src={project.cover}
            alt={pick(project.title)}
            sizes="(min-width: 1024px) 60vw, 94vw"
            variant="full"
            priority
            className="project-detail__cover mx-auto max-h-[640px] w-full object-contain"
          />
        </div>
      ) : hasExternal && !src ? (
        <div className="project-detail__media bg-black" data-project-chapter="media">
          {coverEntrance}
          <ExternalPlayer
            video={project.videos[activeVideo].external!}
            poster={webpLarge(poster) ?? poster}
          />
        </div>
      ) : !project.stillOnly && src ? (
        <div className="project-detail__media bg-black" data-project-chapter="media">
          {coverEntrance}
          <VideoPlayer
            src={src}
            poster={webpLarge(poster) ?? poster}
            portrait={project.orientation === "portrait"}
            sample={project.isPlaceholder}
          />
        </div>
      ) : null}

      {hasExternal && src && (
        <div className="flex justify-end border-t border-line px-5 py-3 md:px-8">
          <a href={project.videos[activeVideo].external!.url} target="_blank" rel="noopener noreferrer" className="label-caps text-muted transition-colors hover:text-white">
            {t("modal.originalPost")}
          </a>
        </div>
      )}

      {/* Multiple clips */}
      {project.videos.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-line px-5 py-4 md:px-8">
          {project.videos.map((video, index) => (
            <button
              key={`${video.src}-${index}`}
              type="button"
              onClick={() => setActiveVideo(index)}
              aria-pressed={activeVideo === index}
              className={`label-caps shrink-0 rounded-full border px-4 py-2 transition-colors duration-300 ${
                activeVideo === index
                  ? "border-white bg-white text-ink"
                  : "border-line text-muted hover:border-white/40 hover:text-white"
              }`}
            >
              {String(index + 1).padStart(2, "0")} · {pick(video.label)}
            </button>
          ))}
        </div>
      )}

      {project.isPlaceholder && (
        <div className="flex items-start gap-3 border-y border-line bg-white/[0.02] px-5 py-4 md:px-8">
          <IconAlert size={16} className="mt-0.5 shrink-0 text-muted" />
          <p className="text-[12px] leading-[1.8] text-muted">
            {t("modal.placeholder")}
          </p>
        </div>
      )}

      {/* Details */}
      <div className="project-detail__body px-5 py-10 md:px-8 md:py-14">
        <div className={project.process.length ? "grid gap-12 lg:grid-cols-12 lg:gap-16" : "max-w-3xl"}
          data-project-chapter="overview" data-project-reveal>
          <div className="space-y-9 lg:col-span-7">
            <div>
              <SectionLabel label={t("modal.overview")} />
              <p className="mt-5 text-[14px] leading-[1.95] text-white/80 md:text-[15px]">
                {pick(project.description)}
              </p>
            </div>
            <div>
              <SectionLabel label={t("modal.concept")} />
              <p className="mt-5 text-[14px] leading-[1.95] text-white/80 md:text-[15px]">
                {pick(project.concept)}
              </p>
            </div>
          </div>

          {project.process.length > 0 && <div className="lg:col-span-5">
            <SectionLabel label={t("modal.process")} />
            <ol className="mt-6">
              {project.process.map((step, index) => (
                <li
                  key={index}
                  className="flex gap-4 border-b border-line/70 py-3.5 text-[13px] leading-[1.7] text-muted"
                >
                  <span className="eyebrow shrink-0 pt-0.5 text-muted-2">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {pick(step)}
                </li>
              ))}
            </ol>
          </div>}
        </div>

        {stills.length > 0 && (
          <section aria-label={t("modal.stills")} data-project-chapter="stills" className="mt-14 border-t border-line pt-10">
            <SectionLabel label={t("modal.stills")} />
            <div className="mt-7 grid items-start gap-6 sm:grid-cols-2">
              {stills.map((image) => (
                <figure key={image.src} data-project-reveal className="project-detail__still media-frame grain overflow-hidden bg-ink">
                  <Picture
                    src={image.src}
                    alt={pick(image.caption)}
                    sizes="(min-width: 640px) 45vw, 94vw"
                    variant="full"
                    className="project-detail__image max-h-[620px] w-full bg-black object-contain"
                  />
                  <figcaption className="border-t border-line px-4 py-4">
                    <p className="text-[12px] leading-relaxed text-white/80">{pick(image.caption)}</p>
                    {image.origin && <p className="eyebrow mt-2 text-[10px] leading-relaxed text-muted-2">{pick(image.origin)}</p>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
        {project.sourceNote && (
          <div className="mt-10 border-l border-line pl-5">
            <p className="eyebrow text-muted-2">{t("modal.source")}</p>
            <p className="mt-3 max-w-4xl text-[12px] leading-[1.9] text-muted">{pick(project.sourceNote)}</p>
          </div>
        )}

      </div>

      {nextProject && <ProjectNext project={nextProject} scrollRef={scrollRef} onOpen={onOpenProject} />}
    </ModalShell>
  );
}

/** Standalone showreel dialog opened from the hero. */
export function ReelModal({ onClose }: { onClose: () => void }) {
  const { t } = useLanguage();
  return (
    <ModalShell
      onClose={onClose}
      label={t("hero.reelTitle")}
      maxWidth="max-w-[1280px]"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4 pr-16 md:px-8">
        <p className="eyebrow">
          {t("hero.reelTitle")} / {site.brandFull}
        </p>
      </div>
      <VideoPlayer
        src={site.hero.reel}
        poster={webpLarge(site.hero.cover) ?? undefined}
        autoPlay
      />
      <p className="eyebrow px-5 py-5 leading-[1.9] text-muted-2 md:px-8">
        {t("hero.reelNote")}
      </p>
    </ModalShell>
  );
}
