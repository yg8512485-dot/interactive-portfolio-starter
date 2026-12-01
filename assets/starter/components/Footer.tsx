"use client";

import { site } from "@/data/site";
import { useLanguage } from "@/components/LanguageProvider";
import { Contact } from "@/components/Contact";
import { useDesktopViewport } from "@/lib/useDesktopViewport";
import { LangSwitch } from "@/components/Navbar";
import { useMotionPreference } from "@/lib/useMotionPreference";
import { IconArrowUp } from "@/components/Icons";

const links = [
  { href: "#work", key: "nav.work" },
  { href: "#about", key: "nav.about" },
  { href: "#contact", key: "nav.contact" },
] as const;

function FooterDetails({ integrated }: { integrated: boolean }) {
  const { t, pick } = useLanguage();
  const reduce = useMotionPreference();
  const linkClass = "label-caps link-underline text-muted transition-colors duration-300 hover:text-white";
  const owner = integrated && site.about.name ? pick(site.about.name) : site.brandFull;

  return (
    <div className={integrated ? "contact-footer-info" : undefined}>
      <div className={integrated ? "contact-footer-tools" : "mt-12 grid gap-12"}>
        <div>
          <p className="eyebrow text-white/55">{t("footer.nav")}</p>
          <nav className="footer-links mt-6 flex flex-col items-start gap-3.5" aria-label={t("footer.nav")}>
            {!integrated && <a href="#top" className={linkClass}>TOP</a>}
            {links.map((link) => (
              <a key={link.href} href={link.href} className={linkClass}>{t(link.key)}</a>
            ))}
          </nav>
        </div>
        <div className="footer-preferences">
          <div>
            <p className="eyebrow text-white/55">{t("footer.lang")}</p>
            <LangSwitch className="footer-language mt-6" />
          </div>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" })}
            className="footer-top btn-line group mt-9 !px-4 !py-3"
          >
            {t("footer.top")}
            <IconArrowUp size={14} className="transition-transform duration-500 group-hover:-translate-y-1" />
          </button>
        </div>
      </div>

      <div className="footer-credits mt-16 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="eyebrow text-muted-2">© {new Date().getFullYear()} {owner}. {t("footer.rights")}.</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {site.icp && (
            <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer" className={linkClass}>
              {site.icp}
            </a>
          )}
          <p className="eyebrow text-muted-2">3D MODELING / AI ANIMATION / BLENDER</p>
        </div>
      </div>
    </div>
  );
}

export function Footer() {
  const desktop = useDesktopViewport();
  const { t } = useLanguage();
  const details = <FooterDetails integrated={desktop} />;

  return (
    <footer className="portfolio-closing" id={desktop ? "site-footer" : undefined}>
      <Contact desktop={desktop}>{desktop && details}</Contact>
      {!desktop && (
        <div id="site-footer" className="exhibit-footer border-t border-[#414e42]">
          <div className="shell py-16 md:py-20">
            <p className="font-display text-[clamp(1.9rem,4.6vw,4.2rem)] font-semibold uppercase leading-none tracking-tightest text-white">
              {site.about.name ? `${site.about.name.en} · ${site.about.name.zh}` : site.brandFull}
            </p>
            <p className="eyebrow mt-5 text-muted-2">{t("footer.tagline")}</p>
            {details}
          </div>
        </div>
      )}
    </footer>
  );
}
