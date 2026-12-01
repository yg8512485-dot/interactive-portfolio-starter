"use client";

import { CATEGORIES, projectsByCategory } from "@/data/projects";
import { useLanguage } from "@/components/LanguageProvider";
import { Reveal } from "@/components/Reveal";
import { IconArrowUpRight } from "@/components/Icons";
import { Picture } from "@/components/Picture";
import type { CategoryId } from "@/lib/types";

interface CategoryBlocksProps {
  onSelect: (id: CategoryId) => void;
  onOpen: (id: string) => void;
}

/** One dedicated display area per discipline. */
export function CategoryBlocks({ onSelect, onOpen }: CategoryBlocksProps) {
  const { t, pick } = useLanguage();

  return (
    <section id="practice" className="border-t border-line py-24 md:py-32">
      <div className="shell">
        <Reveal>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-end gap-5 md:gap-8">
              <span className="section-numeral text-[clamp(3.6rem,9vw,9rem)] text-white/[0.13]">
                03
              </span>
              <div className="pb-2 md:pb-4">
                <p className="archive-label">{t("cat.eyebrow")}</p>
                <h2 className="serif-display mt-3 text-[clamp(2rem,5.2vw,4.6rem)] uppercase text-white">
                  {t("cat.title")}
                </h2>
              </div>
            </div>
            <p className="max-w-[380px] text-[13px] leading-[1.9] text-muted lg:pb-3">
              {t("cat.intro")}
            </p>
          </div>
        </Reveal>

        <div className="mt-16 md:mt-24">
          {CATEGORIES.map((category, blockIndex) => {
            const items = projectsByCategory(category.id);
            return (
              <Reveal key={category.id} delay={blockIndex * 0.04}>
                <div className="grid gap-10 border-t border-line py-14 lg:grid-cols-12 lg:gap-12 lg:py-20">
                  <div className="lg:col-span-5">
                    <div className="flex items-baseline gap-5">
                      <span className="section-numeral text-[clamp(3.4rem,6vw,6rem)] text-white/[0.13]">
                        {category.index}
                      </span>
                      <span className="archive-label">{pick(category.subtitle)}</span>
                    </div>
                    <h3 className="serif-display mt-5 text-[clamp(1.7rem,3vw,3.1rem)] uppercase text-white">
                      {pick(category.name)}
                    </h3>
                    <p className="mt-5 max-w-[380px] text-[13px] leading-[1.9] text-muted md:text-[14px]">
                      {pick(category.description)}
                    </p>
                    <div className="mt-9 flex flex-wrap items-center gap-6">
                      <button
                        type="button"
                        onClick={() => onSelect(category.id)}
                        className="btn-line group !px-5 !py-3"
                      >
                        {t("cat.viewAll")}
                        <IconArrowUpRight
                          size={14}
                          className="transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                      </button>
                      <span className="eyebrow text-muted-2">
                        {String(items.length).padStart(2, "0")} {t("cat.works")}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:col-span-7">
                    {items.length > 0 ? (
                      items.slice(0, 2).map((project) => (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => onOpen(project.id)}
                          aria-label={`${t("work.view")}: ${pick(project.title)}`}
                          className="group block text-left"
                        >
                          <div className="media-frame grain grain-live relative aspect-[4/3] w-full">
                            <Picture
                              src={project.cover}
                              alt={pick(project.title)}
                              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 32vw, 60vw"
                              className="h-full w-full object-cover opacity-85 transition-all duration-[900ms] ease-expo group-hover:scale-[1.06] group-hover:opacity-100"
                            />
                            <span className="plate-dispersion" aria-hidden="true" />
                            <span className="plate-sweep" aria-hidden="true" />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                            <span className="pill archive-label absolute bottom-3 left-3 text-white/75">
                              {project.index}
                            </span>
                          </div>
                          <div className="mt-3 flex items-start justify-between gap-2">
                            <span className="truncate serif-display text-[15px] text-white/90 transition-colors group-hover:text-white/60 md:text-[17px]">
                              {pick(project.title)}
                            </span>
                            <span className="archive-label shrink-0 text-muted-2">
                              {project.year}
                            </span>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="col-span-2 flex aspect-[4/3] items-center justify-center border border-dashed border-line">
                        <span className="eyebrow text-muted-2">{t("cat.empty")}</span>
                      </div>
                    )}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
