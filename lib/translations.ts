import { pl } from "./messages/pl";
import { en } from "./messages/en";
import { de } from "./messages/de";
import { hu } from "./messages/hu";

export type Language = "PL" | "EN" | "DE" | "HU";
export type Messages = typeof pl;

export const DEFAULT_LANGUAGE: Language = "PL";
export const SUPPORTED_LANGUAGES: readonly Language[] = ["PL", "EN", "DE", "HU"] as const;

export const LANGUAGE_LABELS: Record<Language, { label: string; flag: string }> = {
  PL: { label: "Polski", flag: "🇵🇱" },
  EN: { label: "English", flag: "🇬🇧" },
  DE: { label: "Deutsch", flag: "🇩🇪" },
  HU: { label: "Magyar", flag: "🇭🇺" },
};

export const isSupportedLanguage = (lang: string): lang is Language =>
  SUPPORTED_LANGUAGES.includes(lang.toUpperCase() as Language);

export function fixOrphansInString(text: string): string {
  if (!text || typeof text !== "string") return text;
  if (
    text.startsWith("/") ||
    text.startsWith("http") ||
    text.includes(".avif") ||
    text.includes(".webp") ||
    text.includes(".jpg") ||
    text.includes(".jpeg") ||
    text.includes(".png") ||
    text.includes(".jfif") ||
    text.includes(".svg") ||
    text.includes("@")
  ) {
    return text;
  }
  const pattern =
    /(^|[\s\u00A0(„"'\-–—])([a-zA-Z]{1}|[dD][oO]|[nN][aA]|[oO][dD]|[pP][oO]|[wW][eE]|[zZ][eE]|[zZ][aA]|[kK][uU])\s+/g;
  return text.replace(pattern, "$1$2\u00A0").replace(pattern, "$1$2\u00A0");
}

export function applyOrphanFix<T>(value: T): T {
  if (typeof value === "string") return fixOrphansInString(value) as unknown as T;
  if (Array.isArray(value)) return value.map((item) => applyOrphanFix(item)) as unknown as T;
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      result[key] = applyOrphanFix(val);
    }
    return result as T;
  }
  return value;
}

const rawMap: Record<Language, Messages> = { PL: pl, EN: en, DE: de, HU: hu };
const processedCache = new Map<Language, Messages>();

export const getTranslations = (lang: string | Language): Messages => {
  const candidate = (lang || DEFAULT_LANGUAGE).toUpperCase() as Language;
  const normalized = SUPPORTED_LANGUAGES.includes(candidate) ? candidate : DEFAULT_LANGUAGE;
  const cached = processedCache.get(normalized);
  if (cached) return cached;
  const processed = applyOrphanFix(rawMap[normalized]);
  processedCache.set(normalized, processed);
  return processed;
};
