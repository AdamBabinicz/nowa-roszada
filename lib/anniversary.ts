import type { Language } from "@/lib/translations";

export const FOUNDING_YEAR = 2006;

export function getWarsawYear(date: Date = new Date()): number {
  try {
    const formatted = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Warsaw",
      year: "numeric",
    }).format(date);
    const parsed = Number(formatted);
    if (Number.isInteger(parsed) && parsed >= FOUNDING_YEAR) {
      return parsed;
    }
  } catch {
    // Fallback poniżej
  }
  return Math.max(FOUNDING_YEAR, date.getFullYear());
}

export function getClubAnniversary(date: Date = new Date()): {
  currentYear: number;
  years: number;
  rangeLabel: string;
} {
  const currentYear = getWarsawYear(date);
  const years = Math.max(1, currentYear - FOUNDING_YEAR);
  return {
    currentYear,
    years,
    rangeLabel: `${FOUNDING_YEAR}–${currentYear}`,
  };
}

/**
 * Dynamicznie aktualizuje napisy rocznicowe:
 * 1. Zamienia rok 2026 na bieżący rok kalendarzowy (np. 2027, 2028...).
 * 2. Zamienia "{years}" lub "20 lat" / "20 LAT" na aktualny staż klubu
 *    z poprawną gramatycznie odmianą w PL, EN, DE i HU.
 */
export function formatDynamicAnniversaryText(
  text: string,
  currentYear: number,
  years: number,
  lang: Language,
): string {
  if (!text) return "";

  let result = text.replace(/2026/g, String(currentYear));

  if (result.includes("{years}")) {
    result = result.replaceAll("{years}", String(years));
  }

  let yearsUnitLower = "lat";
  let yearsUnitUpper = "LAT";

  if (lang === "PL") {
    const lastDigit = years % 10;
    const lastTwoDigits = years % 100;

    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
      yearsUnitLower = "lat";
      yearsUnitUpper = "LAT";
    } else if (lastDigit >= 2 && lastDigit <= 4) {
      yearsUnitLower = "lata";
      yearsUnitUpper = "LATA";
    } else {
      yearsUnitLower = "lat";
      yearsUnitUpper = "LAT";
    }
  } else if (lang === "EN") {
    const unit = years === 1 ? "year" : "years";
    yearsUnitLower = unit;
    yearsUnitUpper = unit.toUpperCase();
  } else if (lang === "DE") {
    yearsUnitLower = "Jahre";
    yearsUnitUpper = "JAHRE";
  } else if (lang === "HU") {
    yearsUnitLower = "év";
    yearsUnitUpper = "ÉV";
  }

  result = result.replace(
    /20\s*(LAT|LATA|YEARS|YEAR|JAHRE|ÉV)\b/g,
    `${years} ${yearsUnitUpper}`,
  );

  result = result.replace(
    /20\s*(lat|lata|years|year|jahre|év)\b/gi,
    (match) => {
      const isUpper = match.toUpperCase() === match;
      return `${years} ${isUpper ? yearsUnitUpper : yearsUnitLower}`;
    },
  );

  return result;
}