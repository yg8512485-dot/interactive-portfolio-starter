"use client";

import { site } from "@/data/site";
import { useLanguage } from "@/components/LanguageProvider";
import { LifeSpace } from "@/components/LifeSpace";
import { Reveal } from "@/components/Reveal";
import type { DictKey } from "@/data/i18n";
import styles from "./PersonalSections.module.css";

function SectionLabel({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px w-6 bg-[#74816f]" />
      <span className="eyebrow about-label">{label}</span>
    </div>
  );
}

export function About() {
  const { t, pick } = useLanguage();

  const lists: { key: DictKey; items: string[] }[] = [
    { key: "about.skillsLabel", items: site.about.skills },
  ];

  return (
    <section id="about" data-scene="about" className="about-exhibit py-24 md:py-36">
      <div className="shell">
        <div className="life-intro">
          <div className="life-identity">
            <Reveal>
              <h2 className="serif-display text-[clamp(3rem,7vw,7.5rem)] uppercase">{t("about.title")}</h2>
            </Reveal>
            <div className={styles.aboutProfile}>
              {site.about.name && (
                <div>
                  <h3 className="font-display text-[clamp(2rem,4vw,4rem)] font-medium tracking-[-0.04em]">{pick(site.about.name)}</h3>
                  {site.about.role && <p className={`${styles.profileRole} about-copy`}>{pick(site.about.role)}</p>}
                  {site.about.location && <p className={`${styles.profileLocation} about-label`}>{pick(site.about.location)}</p>}
                </div>
              )}
              <p className={`${styles.profileSummary} about-copy`}>
                {pick(site.about.bio)}
              </p>
            </div>
          </div>
          <LifeSpace />
        </div>

        {(site.about.experience?.length ?? 0) > 0 && (
          <section className={styles.experience} aria-labelledby="about-experience-heading">
            <h3 id="about-experience-heading" className={styles.sectionHeading}>{t("about.experience")}</h3>
            <ul className={styles.experienceList}>
              {site.about.experience?.map((entry) => (
                <li key={`${entry.period}-${entry.title.en}`} className={`${styles.experienceItem} border-line`}>
                  <p className={`${styles.experienceDate} about-label`}>{entry.period}</p>
                  <h4 className={styles.experienceTitle}>{pick(entry.title)}</h4>
                  <p className={`${styles.experienceCopy} about-copy`}>{pick(entry.description)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="life-bio grid gap-16 border-t border-line pt-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <Reveal>
              <h3 className={styles.sectionHeading}>{t("about.bioLabel")}</h3>
              <p className="mt-4 max-w-[760px] text-[clamp(1.05rem,1.55vw,1.35rem)] leading-[1.75] about-copy">
                {pick(site.about.bio)}
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mt-14 border-t border-line pt-10">
                <SectionLabel label={t("about.philosophyLabel")} />
                <p className="mt-7 max-w-[680px] text-[15px] leading-[1.95] about-copy md:text-[16px]">
                  {pick(site.about.philosophy)}
                </p>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-5">
            <Reveal delay={0.12}>
              <SectionLabel label={t("about.directionsLabel")} />
              <div className="mt-7">
                {site.about.directions.map((direction, index) => (
                  <Reveal
                    key={direction.index} y={14} duration={0.64} delay={0.08 + index * 0.055}
                    className="about-exhibit__direction group grid grid-cols-[36px_1fr] gap-4 border-b border-line py-7"
                  >
                    <span className="eyebrow pt-1 about-label">
                      {direction.index}
                    </span>
                    <div>
                      <h3 className="font-display text-[19px] font-medium tracking-[-0.02em] transition-colors duration-500 group-hover:text-[#64543a] md:text-[22px]">
                        {pick(direction.title)}
                      </h3>
                      <p className="mt-2.5 text-[15px] leading-[1.8] about-copy">
                        {pick(direction.description)}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </Reveal>
          </div>
        </div>

        <div className="mt-20 grid gap-12 border-t border-line pt-12 lg:grid-cols-2 lg:gap-20">
          {(site.about.education?.length ?? 0) > 0 && (
            <Reveal>
              <SectionLabel label={t("about.education")} />
              <div className="mt-6">
                {site.about.education?.map((entry) => (
                  <div key={`${entry.period}-${entry.title.en}`} className="border-b border-line py-6">
                    <p className="eyebrow about-label">{entry.period}</p>
                    <h3 className="mt-3 text-[18px] font-medium leading-relaxed">{pick(entry.title)}</h3>
                    <p className="mt-3 text-[15px] leading-[1.8] about-copy">{pick(entry.description)}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          )}
          {(site.about.honors?.length ?? 0) > 0 && (
            <Reveal>
              <SectionLabel label={t("about.honors")} />
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {site.about.honors?.map((honor) => (
                  <div key={honor.period} className="about-honor border border-line p-5">
                    <p className="eyebrow about-label">{honor.period}</p>
                    <p className="mt-3 text-[15px] leading-relaxed about-copy">{pick(honor.title)}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          )}
        </div>

        <div className="mt-20 grid gap-12 border-t border-line pt-12 lg:grid-cols-2 lg:gap-20">
          {lists.map(({ key, items }, i) => (
            <Reveal key={key} delay={i * 0.08}>
              <SectionLabel label={t(key)} />
              <div className="mt-6 flex flex-wrap gap-2">
                {items.map((item) => (
                  <span
                    key={item}
                    className="border border-line px-3.5 py-2 text-[12px] about-copy transition-colors duration-[400ms] hover:border-[#74816f] hover:text-[#283027]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
