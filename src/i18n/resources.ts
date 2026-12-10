import de from "./locales/de.json";
import en from "./locales/en.json";
import type { Language } from "./config";

export type Dict = Record<string, unknown>;

export const RESOURCES: Record<Language, Dict> = { de, en };
