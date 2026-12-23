"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Archive, ArrowUpRight, Calendar, History, MapPin } from "lucide-react";
import type { Language, Messages } from "@/lib/translations";
import {
  TournamentModal,
  type TournamentItem,
} from "@/components/ui/tournament-modal";

interface TournamentsSectionProps {
  currentLanguage?: Language;
  messages: Messages;
}

interface DbTournamentRow {
  id?: number;
  slug?: string;
  title?: string;
  title_en?: string | null;
  title_de?: string | null;
  title_hu?: string | null;
  category?: string;
  tag?: string;
  tag_en?: string | null;
  tag_de?: string | null;
  tag_hu?: string | null;
  day?: string;
  month?: string;
  year?: string;
  location?: string;
  location_en?: string | null;
  location_de?: string | null;
  location_hu?: string | null;
  judge?: string | null;
  pace?: string | null;
  rounds?: string | null;
  entry_fee?: string | null;
  registration_url?: string | null;
  regulations_markdown?: string | null;
  regulations_markdown_en?: string | null;
  regulations_markdown_de?: string | null;
  regulations_markdown_hu?: string | null;
  image?: string | null;
  is_featured?: boolean;
  event_date?: string | null;
  end_date?: string | null;
  is_archived?: boolean;
}

const MONTH_LABELS: Record<Language, string[]> = {
  PL: ["STY", "LUT", "MAR", "KWI", "MAJ", "CZE", "LIP", "SIE", "WRZ", "PAŹ", "LIS", "GRU"],
  EN: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
  DE: ["JAN", "FEB", "MÄR", "APR", "MAI", "JUN", "JUL", "AUG", "SEP", "OKT", "NOV", "DEZ"],
  HU: ["JAN", "FEB", "MÁR", "ÁPR", "MÁJ", "JÚN", "JÚL", "AUG", "SZEP", "OKT", "NOV", "DEC"],
};

type LocalizedField = "title" | "location" | "tag" | "regulations_markdown";

function getDbTranslationOnly(
  row: DbTournamentRow,
  field: LocalizedField,
  lang: Language
): string {
  if (lang === "EN") return row[`${field}_en`] || "";
  if (lang === "DE") return row[`${field}_de`] || "";
  if (lang === "HU") return row[`${field}_hu`] || "";
  return row[field] || "";
}

function pickLocalizedDbField(
  row: DbTournamentRow,
  field: LocalizedField,
  lang: Language
): string {
  return getDbTranslationOnly(row, field, lang) || row[field] || "";
}

function getLocalizedMonthFromIso(
  isoDate: string | null,
  lang: Language,
  fallbackMonth: string
): string {
  if (!isIsoDate(isoDate)) return fallbackMonth;
  const monthIdx = Number(isoDate.slice(5, 7)) - 1;
  if (!Number.isInteger(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return fallbackMonth;
  }
  return MONTH_LABELS[lang][monthIdx] ?? fallbackMonth;
}

interface EnrichedTournament extends TournamentItem {
  eventDate: string | null;
  endDate: string | null;
  isArchived: boolean;
}

type ViewMode = "upcoming" | "archive";

const MONTH_MAP: Record<string, number> = {
  // PL
  STY: 1,
  LUT: 2,
  MAR: 3,
  KWI: 4,
  MAJ: 5,
  CZE: 6,
  LIP: 7,
  SIE: 8,
  WRZ: 9,
  "PAŹ": 10,
  PAZ: 10,
  LIS: 11,
  GRU: 12,
  // EN
  JAN: 1,
  FEB: 2,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  SEPT: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
  // DE
  "JÄN": 1,
  "MÄR": 3,
  MAI: 5,
  OKT: 10,
  DEZ: 12,
  // HU
  "MÁR": 3,
  "ÁPR": 4,
  "MÁJ": 5,
  "JÚN": 6,
  "JÚL": 7,
  SZEP: 9,
  SZEPT: 9,
};

const ARCHIVE_LABELS: Record<
  Language,
  {
    upcomingTab: string;
    archiveTab: string;
    allYears: string;
    archivedBadge: string;
    autoArchiveNotice: string;
    noUpcomingTitle: string;
    noUpcomingDesc: string;
    browseArchiveCta: string;
    noResultsForFilter: string;
    archiveDetailsCta: string;
  }
> = {
  PL: {
    upcomingTab: "Nadchodzące",
    archiveTab: "Archiwum",
    allYears: "Wszystkie lata",
    archivedBadge: "Zakończony",
    autoArchiveNotice:
      "Aktualnie wszystkie zaplanowane turnieje z bieżącego sezonu już się odbyły. Poniżej prezentujemy archiwum — nowe wydarzenia pojawią się tutaj automatycznie po dodaniu.",
    noUpcomingTitle: "Brak nadchodzących turniejów",
    noUpcomingDesc:
      "Nowe terminy na kolejny sezon pojawią się wkrótce. W międzyczasie możesz przejrzeć archiwum dotychczasowych rozgrywek i regulaminów.",
    browseArchiveCta: "Zobacz archiwum",
    noResultsForFilter: "Brak turniejów spełniających wybrane kryteria.",
    archiveDetailsCta: "Szczegóły i regulamin",
  },
  EN: {
    upcomingTab: "Upcoming",
    archiveTab: "Archive",
    allYears: "All years",
    archivedBadge: "Finished",
    autoArchiveNotice:
      "All scheduled tournaments for the current season have already concluded. Below you can browse the archive — new events will appear here automatically once added.",
    noUpcomingTitle: "No upcoming tournaments",
    noUpcomingDesc:
      "New dates for the upcoming season will be published soon. In the meantime, you can explore past tournaments and regulations in the archive.",
    browseArchiveCta: "Browse archive",
    noResultsForFilter: "No tournaments match the selected filters.",
    archiveDetailsCta: "Details & regulations",
  },
  DE: {
    upcomingTab: "Kommende",
    archiveTab: "Archiv",
    allYears: "Alle Jahre",
    archivedBadge: "Beendet",
    autoArchiveNotice:
      "Alle geplanten Turniere der aktuellen Saison haben bereits stattgefunden. Unten finden Sie das Archiv — neue Termine erscheinen hier automatisch nach der Eintragung.",
    noUpcomingTitle: "Keine kommenden Turniere",
    noUpcomingDesc:
      "Neue Termine für die nächste Saison folgen in Kürze. Bis dahin können Sie im Archiv vergangene Turniere und Ausschreibungen einsehen.",
    browseArchiveCta: "Archiv ansehen",
    noResultsForFilter: "Keine Turniere entsprechen den ausgewählten Filtern.",
    archiveDetailsCta: "Details & Ausschreibung",
  },
  HU: {
    upcomingTab: "Közelgő",
    archiveTab: "Archívum",
    allYears: "Minden év",
    archivedBadge: "Befejezett",
    autoArchiveNotice:
      "Az aktuális szezon minden tervezett versenye már véget ért. Alább az archívum látható — az új versenyek felvételük után automatikusan itt jelennek meg.",
    noUpcomingTitle: "Nincs közelgő verseny",
    noUpcomingDesc:
      "A következő szezon időpontjai hamarosan megjelennek. Addig is böngészheti a korábbi versenyeket és kiírásokat az archívumban.",
    browseArchiveCta: "Archívum megtekintése",
    noResultsForFilter: "Nincs a kiválasztott szűrőknek megfelelő verseny.",
    archiveDetailsCta: "Részletek és kiírás",
  },
};

function isIsoDate(raw: unknown): raw is string {
  return typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw);
}

function getTodayWarsawIso(): string {
  try {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Europe/Warsaw",
    }).format(new Date());
  } catch {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
}

function formatIsoDate(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || year < 1900 || year > 2200) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseTournamentDates(
  day: unknown,
  month: unknown,
  year: unknown
): { start: string | null; end: string | null } {
  const yearMatch = String(year ?? "").trim().match(/^(\d{4})$/);
  if (!yearMatch) return { start: null, end: null };
  const yearNum = Number(yearMatch[1]);

  const monthKey = String(month ?? "")
    .trim()
    .replace(/\.+$/, "")
    .toUpperCase();
  const monthNum = MONTH_MAP[monthKey];
  if (!monthNum) return { start: null, end: null };

  const dayMatches = String(day ?? "").match(/\d+/g);
  if (!dayMatches || dayMatches.length === 0) return { start: null, end: null };

  const startDay = Number(dayMatches[0]);
  const endDay = Number(dayMatches[dayMatches.length - 1]);

  const start = formatIsoDate(yearNum, monthNum, startDay);
  const rawEnd = formatIsoDate(yearNum, monthNum, endDay);
  const end = start && rawEnd && rawEnd >= start ? rawEnd : start;

  return { start, end };
}

function resolveTournamentDates(
  day: unknown,
  month: unknown,
  year: unknown,
  dbEventDate?: string | null,
  dbEndDate?: string | null
): { start: string | null; end: string | null } {
  if (isIsoDate(dbEventDate)) {
    const end =
      isIsoDate(dbEndDate) && dbEndDate >= dbEventDate ? dbEndDate : dbEventDate;
    return { start: dbEventDate, end };
  }
  return parseTournamentDates(day, month, year);
}

export function TournamentsSection({
  currentLanguage = "PL",
  messages: t,
}: TournamentsSectionProps) {
  const [filter, setFilter] = useState<string>("ALL");
  const [userSelectedView, setUserSelectedView] = useState<ViewMode | null>(
    null
  );
  const [archiveYear, setArchiveYear] = useState<string>("ALL");
  const [activeTournament, setActiveTournament] =
    useState<TournamentItem | null>(null);
  const [dbTournaments, setDbTournaments] = useState<
    Record<string, DbTournamentRow>
  >({});
  const [dbLoaded, setDbLoaded] = useState(false);
  const deepLinkCheckedRef = useRef(false);

  const isPolish = currentLanguage === "PL";
  const labels = ARCHIVE_LABELS[currentLanguage];
  const todayIso = useMemo(() => getTodayWarsawIso(), []);

  const filterOptions = [
    { label: t.tournaments.filterAll, key: "ALL" },
    { label: t.tournaments.filterMemorials, key: "memorial" },
    { label: t.tournaments.filterLeague, key: "liga" },
    { label: t.tournaments.filterPzszach, key: "klasyfikacyjny" },
  ];

  // Pobieranie aktualnych turniejów i regulaminów z bazy Neon
  useEffect(() => {
    let isMounted = true;

    async function fetchTournamentsFromDb() {
      try {
        const res = await fetch("/api/tournaments");
        if (!res.ok) return;
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && isMounted) {
          const map: Record<string, DbTournamentRow> = {};
          json.data.forEach((item: DbTournamentRow) => {
            if (item.slug) {
              map[item.slug] = item;
            }
          });
          setDbTournaments(map);
        }
      } catch (err) {
        console.warn("Nie udało się pobrać danych turniejów z bazy Neon:", err);
      } finally {
        if (isMounted) setDbLoaded(true);
      }
    }

    const win = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        opts?: { timeout: number }
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | undefined;
    let timerId: number | undefined;
    const startTimer = window.setTimeout(() => {
      if (typeof win.requestIdleCallback === "function") {
        idleId = win.requestIdleCallback(
          () => {
            void fetchTournamentsFromDb();
          },
          { timeout: 3000 }
        );
      } else {
        timerId = window.setTimeout(() => {
          void fetchTournamentsFromDb();
        }, 1000);
      }
    }, 1800);

    return () => {
      window.clearTimeout(startTimer);
      if (timerId) window.clearTimeout(timerId);
      if (idleId && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      isMounted = false;
    };
  }, []);

  // Połączenie słownika z bazą Neon — w tym nowe turnieje (np. 2027) obecne tylko w Neon
  const mergedTournaments = useMemo<EnrichedTournament[]>(() => {
    const knownSlugs = new Set<string>();

    const fromDictionary: EnrichedTournament[] = t.tournaments.items.map(
      (item) => {
        if (item.id) knownSlugs.add(item.id);
        const fromDb = item.id ? dbTournaments[item.id] : undefined;

        const mergedBase: TournamentItem = fromDb
          ? isPolish
            ? {
                ...item,
                title: fromDb.title || item.title,
                location: fromDb.location || item.location,
                category: fromDb.category || item.category,
                tag: fromDb.tag || item.tag,
                day: fromDb.day || item.day,
                month: fromDb.month || item.month,
                year: fromDb.year || item.year,
                judge: fromDb.judge || item.judge || "",
                pace: fromDb.pace || item.pace || "",
                rounds: fromDb.rounds || item.rounds || "",
                entryFee: fromDb.entry_fee || item.entryFee || "",
                registrationUrl:
                  fromDb.registration_url || item.registrationUrl || "",
                regulationsMarkdown:
                  fromDb.regulations_markdown || item.regulationsMarkdown || "",
                image: fromDb.image || item.image || "",
                isFeatured:
                  typeof fromDb.is_featured === "boolean"
                    ? fromDb.is_featured
                    : item.isFeatured,
              }
            : {
                ...item,
                title:
                  getDbTranslationOnly(fromDb, "title", currentLanguage) ||
                  item.title ||
                  fromDb.title ||
                  "",
                location:
                  getDbTranslationOnly(fromDb, "location", currentLanguage) ||
                  item.location ||
                  fromDb.location ||
                  "",
                tag:
                  getDbTranslationOnly(fromDb, "tag", currentLanguage) ||
                  item.tag ||
                  fromDb.tag ||
                  "",
                judge: item.judge || fromDb.judge || "",
                pace: item.pace || fromDb.pace || "",
                rounds: item.rounds || fromDb.rounds || "",
                entryFee: item.entryFee || fromDb.entry_fee || "",
                registrationUrl:
                  item.registrationUrl || fromDb.registration_url || "",
                regulationsMarkdown:
                  getDbTranslationOnly(
                    fromDb,
                    "regulations_markdown",
                    currentLanguage
                  ) ||
                  item.regulationsMarkdown ||
                  fromDb.regulations_markdown ||
                  "",
                image: item.image || fromDb.image || "",
              }
          : item;

        const dates = resolveTournamentDates(
          mergedBase.day,
          mergedBase.month,
          mergedBase.year,
          fromDb?.event_date,
          fromDb?.end_date
        );

        const isArchived =
          Boolean(fromDb?.is_archived) ||
          (dates.end !== null && dates.end < todayIso);

        return {
          ...mergedBase,
          eventDate: dates.start,
          endDate: dates.end,
          isArchived,
        };
      }
    );

    const dbOnly: EnrichedTournament[] = [];
    Object.values(dbTournaments).forEach((row) => {
      const slug = row.slug?.trim();
      if (!slug || knownSlugs.has(slug)) return;

      const dates = resolveTournamentDates(
        row.day,
        row.month,
        row.year,
        row.event_date,
        row.end_date
      );

      const fallbackYear = dates.start
        ? dates.start.slice(0, 4)
        : String(new Date().getFullYear());

      const builtItem = {
        id: slug,
        title: pickLocalizedDbField(row, "title", currentLanguage) || slug,
        category: row.category || "klasyfikacyjny",
        tag: pickLocalizedDbField(row, "tag", currentLanguage),
        day: row.day || (dates.start ? dates.start.slice(8, 10) : ""),
        month: getLocalizedMonthFromIso(
          dates.start,
          currentLanguage,
          row.month || ""
        ),
        year: row.year || fallbackYear,
        location: pickLocalizedDbField(row, "location", currentLanguage),
        judge: row.judge || "",
        pace: row.pace || "",
        rounds: row.rounds || "",
        entryFee: row.entry_fee || "",
        registrationUrl: row.registration_url || "",
        regulationsMarkdown: pickLocalizedDbField(
          row,
          "regulations_markdown",
          currentLanguage
        ),
        image: row.image || "",
        isFeatured: Boolean(row.is_featured),
      } as TournamentItem;

      const isArchived =
        Boolean(row.is_archived) || (dates.end !== null && dates.end < todayIso);

      dbOnly.push({
        ...builtItem,
        eventDate: dates.start,
        endDate: dates.end,
        isArchived,
      });
    });

    return [...fromDictionary, ...dbOnly];
  }, [t.tournaments.items, dbTournaments, isPolish, currentLanguage, todayIso]);

  // Obsługa deep-linku ?turniej=<slug> także dla turniejów archiwalnych i wyłącznie z Neon
  useEffect(() => {
    if (deepLinkCheckedRef.current || typeof window === "undefined") return;
    const slug = new URLSearchParams(window.location.search).get("turniej");
    if (!slug) {
      deepLinkCheckedRef.current = true;
      return;
    }

    const match = mergedTournaments.find((item) => item.id === slug);
    if (match) {
      setActiveTournament(match);
      deepLinkCheckedRef.current = true;
    } else if (dbLoaded) {
      deepLinkCheckedRef.current = true;
    }
  }, [mergedTournaments, dbLoaded]);

  const upcomingTournaments = useMemo(() => {
    return mergedTournaments
      .filter((item) => !item.isArchived)
      .sort((a, b) =>
        (a.eventDate ?? "9999-12-31").localeCompare(b.eventDate ?? "9999-12-31")
      );
  }, [mergedTournaments]);

  const archivedTournaments = useMemo(() => {
    return mergedTournaments
      .filter((item) => item.isArchived)
      .sort((a, b) =>
        (b.endDate ?? b.eventDate ?? "0000-01-01").localeCompare(
          a.endDate ?? a.eventDate ?? "0000-01-01"
        )
      );
  }, [mergedTournaments]);

  const availableArchiveYears = useMemo(() => {
    const years = new Set<string>();
    archivedTournaments.forEach((item) => {
      const y =
        (item.eventDate ? item.eventDate.slice(0, 4) : "") ||
        String(item.year ?? "").trim();
      if (/^\d{4}$/.test(y)) years.add(y);
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [archivedTournaments]);

  const effectiveArchiveYear =
    archiveYear === "ALL" || availableArchiveYears.includes(archiveYear)
      ? archiveYear
      : "ALL";

  const activeView: ViewMode =
    userSelectedView ??
    (upcomingTournaments.length > 0 ? "upcoming" : "archive");

  const visibleTournaments = useMemo(() => {
    const baseList =
      activeView === "upcoming" ? upcomingTournaments : archivedTournaments;

    return baseList.filter((item) => {
      if (filter !== "ALL" && item.category !== filter) return false;
      if (activeView === "archive" && effectiveArchiveYear !== "ALL") {
        const itemYear =
          (item.eventDate ? item.eventDate.slice(0, 4) : "") ||
          String(item.year ?? "").trim();
        if (itemYear !== effectiveArchiveYear) return false;
      }
      return true;
    });
  }, [
    activeView,
    upcomingTournaments,
    archivedTournaments,
    filter,
    effectiveArchiveYear,
  ]);

  const handleOpenTournament = (tournament: TournamentItem) => {
    setActiveTournament(tournament);

    if (typeof window !== "undefined" && tournament.id) {
      const url = new URL(window.location.href);
      url.searchParams.set("turniej", tournament.id);
      window.history.pushState({}, "", url.toString());
    }
  };

  const handleCloseModal = () => {
    setActiveTournament(null);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("turniej");
      window.history.pushState({}, "", url.toString());
    }
  };

  return (
    <section
      id="tournaments"
      className="relative scroll-mt-20 overflow-hidden bg-background py-10 transition-colors sm:scroll-mt-24 sm:py-14 lg:py-16"
    >
      <span
        id="turnieje"
        className="absolute -top-24 pointer-events-none"
        aria-hidden="true"
      />
      <span
        id="turniere"
        className="absolute -top-24 pointer-events-none"
        aria-hidden="true"
      />
      <span
        id="versenyek"
        className="absolute -top-24 pointer-events-none"
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-emerald-700 uppercase dark:text-emerald-400">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>{t.tournaments.eyebrow}</span>
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {t.tournaments.title}{" "}
              <span className="text-emerald-700 dark:text-emerald-400">
                {t.tournaments.titleAccent}
              </span>
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:mt-2.5 sm:text-base">
              {t.tournaments.subtitle}
            </p>
          </div>

          <div className="mt-4 md:mt-0">
            <a
              href="#contact"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              <span>{t.tournaments.viewAll}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Przełącznik: Nadchodzące / Archiwum */}
        <div className="mt-6 flex flex-wrap items-center gap-2 sm:mt-8">
          <button
            type="button"
            aria-pressed={activeView === "upcoming"}
            onClick={() => setUserSelectedView("upcoming")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              activeView === "upcoming"
                ? "bg-emerald-700 text-white shadow-xs"
                : "border border-border/70 bg-muted/30 text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.upcomingTab}</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                activeView === "upcoming"
                  ? "bg-emerald-950 text-white"
                  : "bg-background text-foreground/80"
              }`}
            >
              {upcomingTournaments.length}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={activeView === "archive"}
            onClick={() => setUserSelectedView("archive")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              activeView === "archive"
                ? "bg-emerald-700 text-white shadow-xs"
                : "border border-border/70 bg-muted/30 text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.archiveTab}</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                activeView === "archive"
                  ? "bg-emerald-950 text-white"
                  : "bg-background text-foreground/80"
              }`}
            >
              {archivedTournaments.length}
            </span>
          </button>
        </div>

        {/* Filtry kategorii + filtr lat dla Archiwum */}
        <div className="mt-4 -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-2.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:border-b sm:border-border/50 sm:px-0 sm:pb-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {filterOptions.map((opt) => {
            const isActive = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setFilter(opt.key)}
                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  isActive
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "border border-border/60 bg-muted/30 text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            );
          })}

          {activeView === "archive" && availableArchiveYears.length > 1 && (
            <>
              <span
                className="mx-1 hidden h-5 w-px bg-border sm:inline-block"
                aria-hidden="true"
              />
              <button
                type="button"
                aria-pressed={effectiveArchiveYear === "ALL"}
                onClick={() => setArchiveYear("ALL")}
                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  effectiveArchiveYear === "ALL"
                    ? "bg-foreground text-background shadow-xs"
                    : "border border-border/60 bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                {labels.allYears}
              </button>
              {availableArchiveYears.map((yr) => {
                const isActive = effectiveArchiveYear === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setArchiveYear(yr)}
                    className={`shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      isActive
                        ? "bg-foreground text-background shadow-xs"
                        : "border border-border/60 bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                    }`}
                  >
                    {yr}
                  </button>
                );
              })}
            </>
          )}
        </div>

        {/* Komunikat, gdy wszystkie turnieje przeszły już do archiwum */}
        {activeView === "archive" && upcomingTournaments.length === 0 && (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-600/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-950 sm:text-sm dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200">
            <History
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
              aria-hidden="true"
            />
            <p>{labels.autoArchiveNotice}</p>
          </div>
        )}

        <div className="mt-6 space-y-3 sm:mt-7 sm:space-y-4">
          {visibleTournaments.length === 0 ? (
            activeView === "upcoming" && upcomingTournaments.length === 0 ? (
              <div className="rounded-2xl border border-border/70 bg-card/60 p-8 text-center">
                <Calendar
                  className="mx-auto h-8 w-8 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <h3 className="mt-3 text-base font-bold text-foreground sm:text-lg">
                  {labels.noUpcomingTitle}
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs text-muted-foreground sm:text-sm">
                  {labels.noUpcomingDesc}
                </p>
                {archivedTournaments.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setUserSelectedView("archive")}
                    className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-800"
                  >
                    <Archive className="h-4 w-4" aria-hidden="true" />
                    <span>{labels.browseArchiveCta}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-border/70 bg-card/60 p-8 text-center text-sm text-muted-foreground">
                {labels.noResultsForFilter}
              </div>
            )
          ) : (
            visibleTournaments.map((tournament, idx) => {
              const ctaLabel = tournament.isArchived
                ? labels.archiveDetailsCta
                : t.tournaments.signupCta;

              return (
                <div
                  key={`${tournament.id || tournament.title}-${idx}`}
                  className={`group flex flex-col justify-between gap-3.5 rounded-2xl border p-4 transition-all duration-200 sm:flex-row sm:items-center sm:gap-4 sm:p-5 lg:p-6 ${
                    tournament.isFeatured && !tournament.isArchived
                      ? "border-amber-500/50 bg-gradient-to-r from-amber-500/10 via-card to-card shadow-md dark:border-amber-400/30"
                      : "border-border/70 bg-card/60 backdrop-blur-xs hover:border-emerald-700/40 hover:shadow-md"
                  }`}
                >
                  <div className="flex items-start gap-3 sm:items-center sm:gap-4">
                    <div
                      className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl text-white shadow-sm sm:h-16 sm:w-16 ${
                        tournament.isArchived
                          ? "bg-gradient-to-b from-zinc-700 to-zinc-900 dark:from-zinc-700 dark:to-zinc-950"
                          : "bg-gradient-to-b from-emerald-800 to-emerald-950 dark:from-emerald-900 dark:to-zinc-950"
                      }`}
                    >
                      <span className="text-lg font-black leading-none sm:text-xl">
                        {tournament.day}
                      </span>
                      <span className="mt-0.5 text-[9px] font-bold tracking-wider text-amber-300 uppercase sm:text-[10px]">
                        {tournament.month}
                      </span>
                      <span className="text-[8px] text-zinc-200/90 sm:text-[9px]">
                        {tournament.year}
                      </span>
                    </div>

                    {tournament.image && (
                      <div className="relative hidden h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-amber-500/30 shadow-xs sm:block">
                        <img
                          src={tournament.image}
                          alt={tournament.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {tournament.tag}
                        </span>
                        {tournament.isArchived && (
                          <span className="rounded-full border border-border/70 bg-muted px-2.5 py-0.5 text-[10px] font-bold text-foreground/80">
                            {labels.archivedBadge}
                          </span>
                        )}
                        {tournament.judge && (
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {tournament.judge}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1 text-base font-bold text-foreground transition-colors group-hover:text-emerald-700 dark:group-hover:text-emerald-400 sm:text-lg">
                        {tournament.title}
                      </h3>

                      <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                        <span className="truncate">{tournament.location}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-1 sm:pt-0 sm:shrink-0 sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleOpenTournament(tournament)}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border/80 bg-background px-4 py-2 text-xs font-bold text-foreground shadow-xs transition-colors hover:border-emerald-700 hover:bg-emerald-700 hover:text-white sm:w-auto sm:py-2.5 dark:hover:border-emerald-700 dark:hover:bg-emerald-700"
                      aria-label={`${ctaLabel}: ${tournament.title}`}
                    >
                      <span>{ctaLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <TournamentModal
        tournament={activeTournament}
        isOpen={Boolean(activeTournament)}
        onClose={handleCloseModal}
        messages={t}
        currentLanguage={currentLanguage}
      />
    </section>
  );
}