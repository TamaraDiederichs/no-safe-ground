import de from "./locales/de.json";
import en from "./locales/en.json";
import corrections from "./locales/en-corrections.json";
import type { Language } from "./config";

/**
 * Phrase catalogues keyed by the normalized German source text.
 * Adding a language = drop in a new `<code>.json` with the same keys.
 */
export const PHRASES: Record<Language, Record<string, string>> = {
  de: normalizeCatalogue(de),
  en: normalizeCatalogue({ ...en, ...corrections }),
};

export function normalizePhrase(value: string): string {
  return value.replace(/\u00ad/g, "").replace(/\s+/g, " ").trim();
}

function normalizeCatalogue(catalogue: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(catalogue).map(([key, value]) => [normalizePhrase(key), value]));
}

/** Translate a full German phrase into `lang`; returns null when unknown. */
export function translatePhrase(lang: Language, value: string): string | null {
  const key = normalizePhrase(value);
  if (!key) return null;
  const hit = PHRASES[lang]?.[key];
  return typeof hit === "string" && hit !== key ? hit : null;
}