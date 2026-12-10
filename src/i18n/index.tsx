import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_LANGUAGE,
  FALLBACK_LANGUAGE,
  LANGUAGES,
  STORAGE_KEY,
  detectLanguage,
  isLanguage,
  type Language,
} from "./config";
import { RESOURCES } from "./resources";
import { translatePhrase } from "./phrases";

export { LANGUAGES, type Language } from "./config";

type Vars = Record<string, string | number>;

function lookup(dict: unknown, key: string): string | undefined {
  const parts = key.split(".");
  let node: any = dict;
  for (const p of parts) {
    if (node && typeof node === "object" && p in node) node = node[p];
    else return undefined;
  }
  return typeof node === "string" ? node : undefined;
}

function interpolate(str: string, vars?: Vars) {
  if (!vars) return str;
  return str.replace(/\{\{(\w+)\}\}/g, (m, k) =>
    k in vars ? String(vars[k]) : m,
  );
}

/**
 * Resolve a translation key for a given language.
 * Unknown keys fall back to the fallback language and finally to the key
 * itself, so partially-migrated literals keep rendering unchanged.
 */
export function translateWith(
  lang: Language,
  key: string,
  vars?: Vars,
): string {
  if (!key) return key;
  const hit =
    lookup(RESOURCES[lang], key) ?? lookup(RESOURCES[FALLBACK_LANGUAGE], key);
  return interpolate(hit ?? translatePhrase(lang, key) ?? key, vars);
}

// --- module-level access for non-React code (audio, engines, data helpers) ---
let currentLang: Language = DEFAULT_LANGUAGE;
const listeners = new Set<(l: Language) => void>();

export function getLanguage(): Language {
  return currentLang;
}
export function subscribeLanguage(fn: (l: Language) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
/** Non-reactive translate, safe outside React components. */
export function t(key: string, vars?: Vars): string {
  return translateWith(currentLang, key, vars);
}

type Ctx = {
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: string, vars?: Vars) => string;
};

const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  // Start with the SSR-stable default; the stored/detected language is
  // applied right after hydration so no markup mismatch can occur.
  const [lang, setLangState] = useState<Language>(DEFAULT_LANGUAGE);

  useEffect(() => {
    let next: Language | null = null;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (isLanguage(stored)) next = stored;
    } catch {
      /* storage unavailable */
    }
    if (!next) {
      next = detectLanguage(
        typeof navigator !== "undefined"
          ? [...(navigator.languages ?? []), navigator.language]
          : [DEFAULT_LANGUAGE],
      );
    }
    setLangState(next);
  }, []);

  useEffect(() => {
    currentLang = lang;
    listeners.forEach((fn) => fn(lang));
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = useCallback((l: Language) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang,
      t: (key: string, vars?: Vars) => translateWith(lang, key, vars),
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nContext);
  if (ctx) return ctx;
  // Fallback for components rendered outside the provider (portals/overlays).
  return {
    lang: currentLang,
    setLang: () => {},
    t: (key: string, vars?: Vars) => translateWith(currentLang, key, vars),
  };
}

/** Convenience hook: `const t = useT()`. */
export function useT() {
  return useI18n().t;
}
