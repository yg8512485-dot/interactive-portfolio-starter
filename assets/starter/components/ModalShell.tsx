"use client";

import { motion, useIsPresent, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import { IconClose } from "@/components/Icons";
import { useLanguage } from "@/components/LanguageProvider";

interface ModalShellProps {
  children: ReactNode;
  onClose: () => void;
  label: string;
  maxWidth?: string;
  scrollRef?: RefObject<HTMLDivElement | null>;
  className?: string;
  spatialEntry?: boolean;
  headerCloseRef?: RefObject<HTMLButtonElement | null>;
}

// AnimatePresence can keep the outgoing dialog alive while the next one mounts.
// A shared counter prevents the outgoing cleanup from releasing the new lock,
// or the final cleanup from restoring an intermediate "hidden" value.
let scrollLockCount = 0;
let originalBodyOverflow = "";
let opener: HTMLElement | null = null;

function focusableElements(viewport: HTMLElement) {
  return Array.from(viewport.querySelectorAll<HTMLElement>(
    "a[href], button, input, select, textarea, iframe, summary, [tabindex]",
  )).filter((element) => (
    element.tabIndex >= 0 && !element.matches(":disabled")
    && !element.closest("[inert], [aria-hidden='true']")
    && element.getClientRects().length > 0
    && getComputedStyle(element).visibility === "visible"
  ));
}

/** Shared overlay: escape-to-close, scroll lock, focus management, exit animation. */
export function ModalShell({
  children,
  onClose,
  label,
  maxWidth = "max-w-[1280px]",
  scrollRef,
  className = "",
  spatialEntry = false,
  headerCloseRef,
}: ModalShellProps) {
  const reduce = useReducedMotion();
  const present = useIsPresent();
  const { t } = useLanguage();
  const defaultCloseRef = useRef<HTMLButtonElement>(null);
  const closeRef = headerCloseRef ?? defaultCloseRef;
  const viewportRef = useRef<HTMLDivElement>(null);
  const setViewport = useCallback((node: HTMLDivElement | null) => {
    viewportRef.current = node;
    if (scrollRef) scrollRef.current = node;
  }, [scrollRef]);

  useEffect(() => {
    if (scrollLockCount === 0) {
      originalBodyOverflow = document.body.style.overflow;
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    scrollLockCount += 1;
    document.body.style.overflow = "hidden";
    return () => {
      scrollLockCount = Math.max(0, scrollLockCount - 1);
      if (scrollLockCount === 0) {
        document.body.style.overflow = originalBodyOverflow;
        if (opener?.isConnected) opener.focus({ preventScroll: true });
        opener = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!present) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      const viewport = viewportRef.current;
      if (event.key !== "Tab" || !viewport) return;
      const items = focusableElements(viewport);
      const active = document.activeElement;
      const edge = event.shiftKey ? items[0] : items.at(-1);
      if (active === edge || !viewport.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? items.at(-1) : items[0])?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, present]);

  useEffect(() => {
    if (present) closeRef.current?.focus({ preventScroll: true });
  }, [closeRef, present]);

  return (
    <motion.div
      ref={setViewport}
      role="dialog"
      aria-modal={present || undefined}
      aria-label={label}
      aria-hidden={!present || undefined}
      onClick={(event) => {
        if (present && event.target === event.currentTarget) onClose();
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0.12 : 0.3 }}
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-ink/95 backdrop-blur-xl md:p-6 lg:p-10"
    >
      <motion.div
        inert={!present}
        initial={reduce || spatialEntry ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduce || spatialEntry ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.99 }}
        transition={{
          duration: reduce ? 0.12 : 0.55,
          ease: [0.16, 1, 0.3, 1],
        }}
        className={`${className} exhibit-dialog relative my-0 w-full ${maxWidth} border border-white/[0.08] shadow-[0_40px_120px_rgba(0,0,0,0.6)] md:my-auto`}
      >
        {children}
      </motion.div>

      {!headerCloseRef && <button
        ref={defaultCloseRef}
        type="button"
        inert={!present}
        onClick={onClose}
        aria-label={t("modal.close")}
        className="fixed right-4 top-4 z-[110] flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-ink/85 text-white backdrop-blur-md transition-colors duration-300 hover:bg-white hover:text-ink md:right-8 md:top-8"
      >
        <IconClose size={20} />
      </button>}
    </motion.div>
  );
}
