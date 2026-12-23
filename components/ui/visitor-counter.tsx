"use client";

import { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import type { Language } from "@/lib/translations";

interface VisitorCounterProps {
  label?: string;
  currentLanguage?: Language;
  className?: string;
}

const LOCALE_MAP: Record<Language, string> = {
  PL: "pl-PL",
  EN: "en-GB",
  DE: "de-DE",
  HU: "hu-HU",
};

export function VisitorCounter({
  label = "Odwiedziny:",
  currentLanguage = "PL",
  className = "",
}: VisitorCounterProps) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function recordOrFetchVisit() {
      try {
        const hasVisited = sessionStorage.getItem("roszada_visited_session");
        const method = hasVisited ? "GET" : "POST";
        const response = await fetch("/api/counter", {
          method,
          headers: { "Content-Type": "application/json" },
        });

        if (response.ok) {
          const data = await response.json();
          if (isMounted && typeof data.count === "number") {
            setCount(data.count);
            sessionStorage.setItem("roszada_visited_session", "true");
          }
        }
      } catch {
        // Cichy fallback przy braku połączenia
      }
    }

    const win = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        opts?: { timeout: number },
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | undefined;
    let timerId: number | undefined;
    const startTimer = window.setTimeout(() => {
      if (typeof win.requestIdleCallback === "function") {
        idleId = win.requestIdleCallback(
          () => {
            void recordOrFetchVisit();
          },
          { timeout: 3000 },
        );
      } else {
        timerId = window.setTimeout(() => {
          void recordOrFetchVisit();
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

  if (count === null) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 text-xs text-muted-foreground/60 ${className}`}
        aria-hidden="true"
      >
        <Activity className="h-3 w-3 animate-pulse text-emerald-600" />
        <span>...</span>
      </div>
    );
  }

  const locale = LOCALE_MAP[currentLanguage] || "pl-PL";
  const formattedCount = count.toLocaleString(locale);

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-border hover:text-foreground ${className}`}
      title={`${label} ${formattedCount}`}
    >
      <Activity
        className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
        aria-hidden="true"
      />
      <span className="text-[11px] font-medium">{label}</span>
      <span className="font-mono text-xs font-bold text-foreground">
        {formattedCount}
      </span>
    </div>
  );
}