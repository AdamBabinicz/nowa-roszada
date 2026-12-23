"use client";

import { useEffect, useState } from "react";
import { Snowflake, X } from "lucide-react";

type HolidayLang = "PL" | "EN" | "DE" | "HU";

interface HolidayBannerProps {
  currentLanguage?: HolidayLang;
}

const HOLIDAY_START_ISO = "2026-12-23";
const HOLIDAY_END_ISO = "2027-01-01";
const DISMISS_KEY = "roszada_holiday_2026_dismissed";

const HOLIDAY_COPY: Record<
  HolidayLang,
  {
    eyebrow: string;
    title: string;
    body: string;
    signature: string;
    closeAria: string;
  }
> = {
  PL: {
    eyebrow: "Boże Narodzenie 2026 · Nowy Rok 2027",
    title: "Wesołych Świąt i szczęśliwego Nowego Roku 2027!",
    body: "Wszystkim zawodnikom, dzieciom, rodzicom, trenerom i sympatykom UKS Roszada Radom życzymy spokoju, zdrowia, rodzinnego ciepła oraz samych pięknych ruchów i zwycięstw przy szachownicy — i poza nią.",
    signature: "Zarząd i Trenerzy UKS Roszada Radom",
    closeAria: "Zamknij życzenia świąteczne",
  },
  EN: {
    eyebrow: "Christmas 2026 · New Year 2027",
    title: "Merry Christmas and a Happy New Year 2027!",
    body: "To all players, children, parents, coaches, and supporters of UKS Roszada Radom: we wish you peace, good health, family warmth, and inspiring moves and victories both on and off the chessboard.",
    signature: "Board and Coaches of UKS Roszada Radom",
    closeAria: "Close holiday greeting",
  },
  DE: {
    eyebrow: "Weihnachten 2026 · Neujahr 2027",
    title: "Frohe Weihnachten und ein glückliches neues Jahr 2027!",
    body: "Allen Spielern, Kindern, Eltern, Trainern und Freunden des UKS Roszada Radom wünschen wir Frieden, Gesundheit, familiäre Wärme sowie viele schöne Züge und Erfolge am Schachbrett und darüber hinaus.",
    signature: "Vorstand und Trainer des UKS Roszada Radom",
    closeAria: "Weihnachtsgrüße schließen",
  },
  HU: {
    eyebrow: "Karácsony 2026 · Újév 2027",
    title: "Boldog karácsonyt és eredményes új évet 2027-ben!",
    body: "Az UKS Roszada Radom minden versenyzőjének, gyermekének, szülőjének, edzőjének és szimpatizánsának békét, egészséget, családi meghittséget, valamint sok szép lépést és sikert kívánunk a sakktáblán és azon kívül is.",
    signature: "Az UKS Roszada Radom vezetősége és edzői",
    closeAria: "Ünnepi üdvözlet bezárása",
  },
};

function getTodayWarsawIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function FestiveTreeEmblem() {
  return (
    <div
      className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-500/40 bg-emerald-900 shadow-sm sm:h-16 sm:w-16 dark:border-amber-400/40 dark:bg-emerald-950"
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="h-11 w-11 sm:h-12 sm:w-12" fill="none">
        <path
          d="M32 7l2.5 5.1 5.6.8-4.1 4 1 5.6L32 19.8 27 22.5l1-5.6-4.1-4 5.6-.8L32 7z"
          fill="#fcd34d"
        />
        <path d="M32 19l11 13H21l11-13z" fill="#34d399" />
        <path d="M32 28l14 14H18l14-14z" fill="#10b981" />
        <path d="M32 37l17 15H15l17-15z" fill="#059669" />
        <rect x="28.5" y="52" width="7" height="6" rx="1.5" fill="#d97706" />
        <circle cx="27" cy="34" r="2" fill="#fde68a" />
        <circle cx="37" cy="40" r="2.2" fill="#fca5a5" />
        <circle cx="24" cy="47" r="2" fill="#fde68a" />
        <circle cx="39" cy="48" r="2" fill="#e0f2fe" />
      </svg>
    </div>
  );
}

export function HolidayBanner({
  currentLanguage = "PL",
}: HolidayBannerProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const today = getTodayWarsawIso();
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      // ignore storage errors
    }
    if (today < HOLIDAY_START_ISO || today > HOLIDAY_END_ISO || dismissed) {
      setVisible(false);
    }
  }, []);

  if (!visible) return null;

  const copy = HOLIDAY_COPY[currentLanguage] || HOLIDAY_COPY.PL;

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="bg-gradient-to-b from-emerald-50/70 to-emerald-50/30 pt-3 sm:pt-4 dark:from-emerald-950/30 dark:to-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <aside
          aria-label={copy.title}
          className="relative overflow-hidden rounded-2xl border border-amber-500/45 bg-gradient-to-r from-amber-50 via-white to-emerald-50/90 p-4 pr-11 text-slate-900 shadow-sm sm:p-5 sm:pr-14 dark:border-amber-400/35 dark:from-emerald-900/90 dark:via-emerald-950 dark:to-teal-950 dark:text-white"
        >
          <Snowflake
            className="pointer-events-none absolute -right-4 -bottom-4 h-24 w-24 text-emerald-700/10 dark:text-amber-300/10"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={handleDismiss}
            aria-label={copy.closeAria}
            className="absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-900/10 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-emerald-100 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="relative z-10 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:gap-5">
            <FestiveTreeEmblem />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-amber-900 uppercase dark:text-amber-300">
                <Snowflake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.eyebrow}</span>
              </div>

              <p className="mt-1 text-base font-black tracking-tight text-emerald-950 sm:text-lg dark:text-white">
                {copy.title}
              </p>

              <p className="mt-1 max-w-4xl text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-emerald-50">
                {copy.body}
              </p>

              <p className="mt-1.5 text-xs font-semibold text-emerald-800 dark:text-amber-200">
                — {copy.signature}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
