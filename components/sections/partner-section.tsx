"use client";

import {
  ArrowUpRight,
  Headphones,
  Mic,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
} from "lucide-react";
import type { Messages } from "@/lib/translations";

interface PartnerSectionProps {
  messages: Messages;
}

const CHESS_TACTICS_URL = "https://chesstactics-audio.netlify.app/";
const WAVE_BARS = [
  "h-3",
  "h-5",
  "h-8",
  "h-4",
  "h-9",
  "h-6",
  "h-10",
  "h-5",
  "h-7",
  "h-4",
  "h-6",
  "h-3",
];

export function PartnerSection({ messages: t }: PartnerSectionProps) {
  const p = t.partner;

  if (!p) return null;

  return (
    <section
      id="partner-project"
      className="relative overflow-hidden bg-gradient-to-b from-background via-emerald-50/40 to-background py-10 transition-colors sm:py-14 lg:py-16 dark:from-background dark:via-emerald-950/20 dark:to-background"
      aria-labelledby="partner-project-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-emerald-700/20 bg-gradient-to-br from-emerald-50 via-white to-teal-50/90 p-6 text-slate-900 shadow-lg shadow-emerald-950/5 sm:p-10 lg:p-11 dark:border-emerald-500/30 dark:from-emerald-900 dark:via-emerald-950 dark:to-teal-950 dark:text-white dark:shadow-2xl">
          {/* Subtelne poświaty tła */}
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-300/25 blur-3xl dark:bg-emerald-500/15"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-teal-300/25 blur-3xl dark:bg-teal-500/15"
            aria-hidden="true"
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Lewa kolumna: opis i główny przycisk CTA */}
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/25 bg-emerald-100/90 px-3 py-1 text-xs font-bold tracking-wider text-emerald-950 uppercase dark:border-emerald-400/40 dark:bg-emerald-900/60 dark:text-emerald-200">
                  <Sparkles
                    className="h-3.5 w-3.5 text-emerald-800 dark:text-emerald-300"
                    aria-hidden="true"
                  />
                  <span>{p.featureProject}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-100/80 px-3 py-1 text-xs font-bold tracking-wider text-amber-950 uppercase dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200">
                  <ShieldCheck
                    className="h-3.5 w-3.5 text-amber-800 dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <span>{p.radomBadge}</span>
                </span>
              </div>

              <h2
                id="partner-project-heading"
                className="mt-4 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl lg:text-4xl dark:text-white"
              >
                {p.title}{" "}
                <span className="bg-gradient-to-r from-emerald-800 to-teal-700 bg-clip-text text-transparent dark:from-emerald-300 dark:to-teal-200">
                  {p.titleAccent}
                </span>
              </h2>

              <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-100">
                {p.lead}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <a
                  href={CHESS_TACTICS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-900/15 transition-all duration-200 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-800"
                >
                  <span>{p.cta}</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
                <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-100">
                  {p.appSubtitle}
                </span>
              </div>
            </div>

            {/* Prawa kolumna: zwarty panel audio z 3 cechami (bez dublowania opisu) */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-emerald-700/20 bg-white/85 p-5 shadow-sm backdrop-blur-xs sm:p-6 dark:border-emerald-400/25 dark:bg-emerald-950/60">
                <div className="flex items-center justify-between gap-3 border-b border-emerald-700/15 pb-3.5 dark:border-emerald-400/20">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
                      <Mic className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold tracking-wider text-emerald-900 uppercase dark:text-emerald-200">
                      {p.featureAudio}
                    </span>
                  </div>
                  <div
                    className="flex h-10 items-center gap-1"
                    aria-hidden="true"
                  >
                    {WAVE_BARS.map((heightClass, idx) => (
                      <span
                        key={idx}
                        className={`w-1 rounded-full bg-emerald-600/75 dark:bg-emerald-300/80 ${heightClass}`}
                      />
                    ))}
                  </div>
                </div>

                <ul className="mt-4 space-y-2.5 text-sm font-semibold text-slate-800 dark:text-emerald-50">
                  <li className="flex items-center gap-3 rounded-xl border border-emerald-700/15 bg-emerald-50/75 px-3.5 py-2.5 dark:border-emerald-400/20 dark:bg-emerald-900/40">
                    <Headphones
                      className="h-4 w-4 shrink-0 text-emerald-800 dark:text-emerald-300"
                      aria-hidden="true"
                    />
                    <span>{p.featureBlindfold}</span>
                  </li>
                  <li className="flex items-center gap-3 rounded-xl border border-emerald-700/15 bg-emerald-50/75 px-3.5 py-2.5 dark:border-emerald-400/20 dark:bg-emerald-900/40">
                    <Volume2
                      className="h-4 w-4 shrink-0 text-emerald-800 dark:text-emerald-300"
                      aria-hidden="true"
                    />
                    <span>{p.featureAudio}</span>
                  </li>
                  <li className="flex items-center gap-3 rounded-xl border border-emerald-700/15 bg-emerald-50/75 px-3.5 py-2.5 dark:border-emerald-400/20 dark:bg-emerald-900/40">
                    <Smartphone
                      className="h-4 w-4 shrink-0 text-emerald-800 dark:text-emerald-300"
                      aria-hidden="true"
                    />
                    <span>{p.appNote}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
