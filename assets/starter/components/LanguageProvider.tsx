"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { dictionary } from "@/data/i18n";
import type { DictKey } from "@/data/i18n";
import type { Lang, Localized } from "@/lib/types";

interface LanguageValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggle: () => void;
  t: (key: DictKey) => string;
  /** Pick the active language out of a { en, zh } content field. */
  pick: (value: Localized) => string;
}

const LanguageContext = createContext<LanguageValue | null>(null);
const STORAGE_KEY = "creative-portfolio-lang";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  // Restore the saved choice, otherwise follow the browser language.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "zh") {
        setLangState(saved);
        return;
      }
      if (navigator.language.toLowerCase().startsWith("zh")) {
        setLangState("zh");
      }
    } catch {
      /* storage unavailable — keep default */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);
  const toggle = useCallback(
    () => setLangState((current) => (current === "en" ? "zh" : "en")),
    [],
  );
  const t = useCallback((key: DictKey) => dictionary[key][lang], [lang]);
  const pick = useCallback((value: Localized) => value[lang], [lang]);

  const value = useMemo(
    () => ({ lang, setLang, toggle, t, pick }),
    [lang, setLang, toggle, t, pick],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used inside <LanguageProvider>");
  }
  return ctx;
}
