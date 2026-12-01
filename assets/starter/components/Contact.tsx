"use client";

import { publicAsset } from "@/lib/publicAsset";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { site } from "@/data/site";
import { useLanguage } from "@/components/LanguageProvider";
import { Reveal } from "@/components/Reveal";
import { IconExternal } from "@/components/Icons";
import styles from "./PersonalSections.module.css";

function SectionLabel({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px w-6 bg-white/35" />
      <span className="eyebrow text-white/60">{label}</span>
    </div>
  );
}

function ContactCode({ card }: { card: (typeof site.contact.qr)[number] }) {
  const { pick } = useLanguage();
  const body = (
    <>
      <div className="contact-code-face overflow-hidden rounded-[var(--radius-media)] border border-line bg-white p-2.5 transition-colors duration-500 group-hover:border-white/45">
        <img
          src={publicAsset(card.image)}
          alt={pick(card.alt)}
          width={443}
          height={443}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full"
        />
      </div>
      <div className={`contact-code-caption mt-3 flex items-center justify-between gap-2 ${styles.codeCaption}`}>
        <span className="label-caps text-white/75">{pick(card.label)}</span>
        <span className="eyebrow text-[9px] text-muted-2">{pick(card.hint)}</span>
      </div>
    </>
  );

  return card.href ? (
    <a href={card.href} target="_blank" rel="noopener noreferrer" className="contact-exhibit__link group block">
      {body}
    </a>
  ) : (
    <div className="group">{body}</div>
  );
}

type CopyStatus = "idle" | "copied" | "manual";

async function copyText(value: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // The browser may block Clipboard API access even in a secure context.
  }

  const previousFocus = document.activeElement;
  const temporary = document.createElement("textarea");
  temporary.value = value;
  temporary.readOnly = true;
  temporary.style.cssText = "position:fixed;inset:0 auto auto 0;width:1px;height:1px;opacity:0;pointer-events:none";
  document.body.append(temporary);
  try {
    temporary.focus({ preventScroll: true });
    temporary.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    temporary.remove();
    if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
  }
}

function useCopyFeedback(value: string) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const timer = useRef<number | undefined>(undefined);
  const attempt = useRef(0);
  useEffect(() => () => {
    attempt.current += 1;
    window.clearTimeout(timer.current);
  }, []);

  async function copy() {
    const current = ++attempt.current;
    const copied = await copyText(value);
    if (current !== attempt.current) return;
    window.clearTimeout(timer.current);
    setStatus(copied ? "copied" : "manual");
    if (copied) timer.current = window.setTimeout(() => setStatus("idle"), 3000);
  }

  return { copy, status };
}

function CopyFeedback({ status, value, label, copied }: {
  status: CopyStatus;
  value: string;
  label: string;
  copied: string;
}) {
  const { pick } = useLanguage();
  const manual = status === "manual";

  return (
    <>
      <p role="status" className={status === "idle" ? "sr-only" : styles.copyStatus}>
        {status === "copied" && copied}
        {manual && pick({ zh: "请选中或长按下方文字以复制。", en: "Select or press and hold the text below to copy it." })}
      </p>
      {manual && (
        <input
          className={styles.manualCopy}
          aria-label={label}
          value={value}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </>
  );
}

function EmailAddress({ address, primary = false, className }: { address: string; primary?: boolean; className?: string }) {
  const { t, pick } = useLanguage();
  const { copy, status } = useCopyFeedback(address);
  const href = `mailto:${address}?subject=${encodeURIComponent(t("contact.mailSubject"))}`;
  const copyLabel = pick({ zh: "复制邮箱", en: "Copy email" });
  const copyButton = (
    <button type="button" onClick={copy} aria-label={`${copyLabel} ${address}`}
      className={primary ? styles.contactAction : styles.inlineCopy}>
      {copyLabel}
    </button>
  );

  return (
    <div className={`min-w-0${className ? ` ${className}` : ""}`}>
      {primary ? (
        <>
          <div className={styles.actionRow}>
            <a href={href} className={`${styles.contactAction} ${styles.sendEmail}`}>
              {pick({ zh: "发邮件", en: "Send email" })}
            </a>
            {copyButton}
          </div>
          <p className={styles.primaryAddress}>{address}</p>
        </>
      ) : (
        <>
          <a href={href} className="contact-exhibit__link contact-mail-address inline-block text-white hover:text-white/70">{address}</a>
          <div>{copyButton}</div>
        </>
      )}
      <CopyFeedback status={status} value={address} label={t("contact.emailLabel")} copied={t("contact.copied")} />
    </div>
  );
}

function SharePortfolio({ url }: { url: string }) {
  const { pick } = useLanguage();
  const { copy, status } = useCopyFeedback(url);
  const sharing = useRef(false);

  async function share() {
    if (sharing.current) return;
    sharing.current = true;
    try {
      if (navigator.share) {
        try {
          await navigator.share({ title: pick(site.seo.title), url });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
        }
      }
      await copy();
    } finally {
      sharing.current = false;
    }
  }

  return (
    <div>
      <button type="button" className={styles.contactAction} onClick={share}>
        {pick({ zh: "分享作品集", en: "Share portfolio" })}
      </button>
      <CopyFeedback
        status={status}
        value={url}
        label={pick({ zh: "作品集链接", en: "Portfolio link" })}
        copied={pick({ zh: "已复制链接", en: "Link copied" })}
      />
    </div>
  );
}

function MobileContactExtras() {
  const wechat = site.contact.qr.find((card) => card.id === "wechat");
  const portfolio = site.contact.qr.find((card) => card.id === "portfolio");
  if (!wechat && !portfolio?.href) return null;

  return (
    <div className={styles.mobileExtras}>
      {portfolio?.href && <SharePortfolio url={portfolio.href} />}
      {wechat && (
        <div className={styles.mobileQr}>
          <ContactCode card={wechat} />
        </div>
      )}
    </div>
  );
}

export function Contact({ desktop, children }: { desktop: boolean; children?: ReactNode }) {
  const { t, pick, lang } = useLanguage();
  const [primaryEmail] = site.contact.emails;

  return (
    <section id="contact" data-scene="contact" className="contact-exhibit grain relative border-t py-24 md:py-36">
      <div className="contact-layout shell relative">
        <div className="contact-heading">
          <Reveal>
            {desktop && <p className="contact-tagline eyebrow">{t("footer.tagline")}</p>}
            <h2 className="serif-display text-[clamp(2.7rem,7vw,7.8rem)] uppercase leading-[1.04] text-white">
              <span className="block">{t("contact.title1")}</span>
              <span
                className={`block ${
                  lang === "en" ? "hero-stroke" : "text-white/70"
                }`}
              >
                {t("contact.title2")}
              </span>
            </h2>
          </Reveal>
        </div>

        {primaryEmail && <EmailAddress address={primaryEmail} primary className={styles.mobilePrimary} />}

        <div className="contact-details mt-10 grid gap-10 lg:mt-24 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <Reveal>
              <p className="max-w-[360px] text-[15px] leading-[1.9] text-muted md:text-[16px]">
                {t("contact.subtitle")}
              </p>
              <p className="mt-6 max-w-[360px] border-l border-line pl-4 text-[15px] leading-[1.8] text-muted-2 lg:mt-10">
                {pick(site.contact.note)}
              </p>
            </Reveal>
          </div>

          <div className="lg:col-span-7">
            {site.contact.emails.length > 0 && <Reveal delay={0.08}>
              <SectionLabel label={t("contact.emailLabel")} />
              <div className="contact-mail-list mt-4 border-b border-line pb-2 lg:mt-6 lg:pb-4">
                {site.contact.emails.map((address, index) => (
                  <EmailAddress key={address} address={address} className={index === 0 ? styles.desktopPrimary : undefined} />
                ))}
              </div>
            </Reveal>}

            {site.contact.socials.length > 0 && <Reveal delay={0.14}>
              <div className="mt-12">
                <SectionLabel label={t("contact.socialLabel")} />
                <div className="mt-6 grid gap-x-10 sm:grid-cols-2">
                  {site.contact.socials.map((social) => {
                    const href = social.url.trim();
                    return href ? (
                      <a
                        key={social.label}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="contact-exhibit__link group flex items-center justify-between border-b border-line py-5 text-white transition-colors duration-[400ms] hover:text-white/60"
                      >
                        <span className="label-caps">{social.label}</span>
                        <IconExternal
                          size={16}
                          className="text-muted-2 transition-all duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                        />
                      </a>
                    ) : (
                      <div
                        key={social.label}
                        className="flex items-center justify-between border-b border-line py-5"
                      >
                        <span className="label-caps text-muted">{social.label}</span>
                        <span className="label-caps text-[9px] text-muted-2">
                          {t("contact.linkEmpty")}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Reveal>}
          </div>
          {children}
        </div>
        <MobileContactExtras />
        {site.contact.qr.length > 0 && (
          <div className={`contact-codes-pin ${styles.desktopCodes}`}>
            <div className="contact-codes grid max-w-[460px] grid-cols-2 gap-4 sm:gap-5">
              {site.contact.qr.map((card) => <ContactCode key={card.id} card={card} />)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
