// Central i18n configuration. Adding a language = add a locale JSON file,
// import it in ./resources.ts and list its code here.
export const LANGUAGES = [
  { code: "de", label: "Deutsch", short: "DE" },
  { code: "en", label: "English", short: "EN" },
] as const;

export type Language = (typeof LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: Language = "en";
export const FALLBACK_LANGUAGE: Language = "en";
export const STORAGE_KEY = "nsg.lang";

export function isLanguage(v: unknown): v is Language {
  return typeof v === "string" && LANGUAGES.some((l) => l.code === v);
}

/** Browser detection: German -> de, everything else -> English. */
export function detectLanguage(navLangs?: readonly string[]): Language {
  const list = navLangs ?? [];
  for (const raw of list) {
    const base = raw.toLowerCase().split("-")[0];
    if (isLanguage(base)) return base;
  }
  return DEFAULT_LANGUAGE;
}
