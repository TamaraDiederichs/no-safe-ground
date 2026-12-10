import type { Language } from "./config";
import { translatePhrase } from "./phrases";

export type LocalizedValue = { source: string; value: string };

/** Keep the source only while the current value is still our own output. */
export function localizeValue(
  current: string,
  lang: Language,
  previous?: LocalizedValue,
): LocalizedValue {
  const source = previous && current === previous.value ? previous.source : current;
  const translated = lang === "de" ? null : translatePhrase(lang, source);
  const value = translated == null
    ? source
    : (source.match(/^\s*/)?.[0] ?? "") + translated + (source.match(/\s*$/)?.[0] ?? "");
  return { source, value };
}