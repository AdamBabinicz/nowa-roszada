"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  type Language,
  type Messages,
} from "@/lib/translations";
import {
  getInitialPolishTranslations,
  loadClientTranslations,
} from "@/lib/translations-client";
import { Header } from "@/components/layout/header";
import { HolidayBanner } from "@/components/ui/holiday-banner";
import { HeroSection } from "@/components/sections/hero-section";
import { NewsSection } from "@/components/sections/news-section";
import { SchoolsSection } from "@/components/sections/schools-section";
import { VenuesSection } from "@/components/sections/venues-section";
import { AnniversarySection } from "@/components/sections/anniversary-section";

const TournamentsSection = dynamic(() =>
  import("@/components/sections/tournaments-section").then((m) => m.TournamentsSection),
);
const GallerySection = dynamic(() =>
  import("@/components/sections/gallery-section").then((m) => m.GallerySection),
);
const ParentsSection = dynamic(() =>
  import("@/components/sections/parents-section").then((m) => m.ParentsSection),
);
const PartnerSection = dynamic(() =>
  import("@/components/sections/partner-section").then((m) => m.PartnerSection),
);
const PartnerBanner = dynamic(() =>
  import("@/components/sections/partner-banner").then((m) => m.PartnerBanner),
);
const ContactSection = dynamic(() =>
  import("@/components/sections/contact-section").then((m) => m.ContactSection),
);
const Footer = dynamic(() =>
  import("@/components/layout/footer").then((m) => m.Footer),
);
const CookieBanner = dynamic(
  () => import("@/components/ui/cookie-banner").then((m) => m.CookieBanner),
  { ssr: false },
);
const JubileeSpotlightModal = dynamic(
  () => import("@/components/ui/jubilee-spotlight-modal").then((m) => m.JubileeSpotlightModal),
  { ssr: false },
);
const ScrollToTop = dynamic(
  () => import("@/components/ui/scroll-to-top").then((m) => m.ScrollToTop),
  { ssr: false },
);

const HASH_TRANSLATIONS: Record<string, Record<Language, string>> = {
  aktualnosci: { PL: "aktualnosci", EN: "news", DE: "aktuelles", HU: "hirek" },
  news: { PL: "aktualnosci", EN: "news", DE: "aktuelles", HU: "hirek" },
  aktuelles: { PL: "aktualnosci", EN: "news", DE: "aktuelles", HU: "hirek" },
  hirek: { PL: "aktualnosci", EN: "news", DE: "aktuelles", HU: "hirek" },
  szkoly: { PL: "szkoly", EN: "schools", DE: "schulen", HU: "iskolak" },
  schools: { PL: "szkoly", EN: "schools", DE: "schulen", HU: "iskolak" },
  schulen: { PL: "szkoly", EN: "schools", DE: "schulen", HU: "iskolak" },
  iskolak: { PL: "szkoly", EN: "schools", DE: "schulen", HU: "iskolak" },
  treningi: { PL: "treningi", EN: "venues", DE: "trainings", HU: "edzesek" },
  venues: { PL: "treningi", EN: "venues", DE: "trainings", HU: "edzesek" },
  trainings: { PL: "treningi", EN: "venues", DE: "trainings", HU: "edzesek" },
  edzesek: { PL: "treningi", EN: "venues", DE: "trainings", HU: "edzesek" },
  anniversary: { PL: "anniversary", EN: "anniversary", DE: "anniversary", HU: "anniversary" },
  jubileusz: { PL: "anniversary", EN: "anniversary", DE: "anniversary", HU: "anniversary" },
  turnieje: { PL: "turnieje", EN: "tournaments", DE: "turniere", HU: "versenyek" },
  tournaments: { PL: "turnieje", EN: "tournaments", DE: "turniere", HU: "versenyek" },
  turniere: { PL: "turnieje", EN: "tournaments", DE: "turniere", HU: "versenyek" },
  versenyek: { PL: "turnieje", EN: "tournaments", DE: "turniere", HU: "versenyek" },
  galeria: { PL: "galeria", EN: "gallery", DE: "galerie", HU: "fotok" },
  gallery: { PL: "galeria", EN: "gallery", DE: "galerie", HU: "fotok" },
  galerie: { PL: "galeria", EN: "gallery", DE: "galerie", HU: "fotok" },
  fotok: { PL: "galeria", EN: "gallery", DE: "galerie", HU: "fotok" },
  przyjaciele: { PL: "przyjaciele", EN: "friends", DE: "freunde", HU: "baratok" },
  friends: { PL: "przyjaciele", EN: "friends", DE: "freunde", HU: "baratok" },
  freunde: { PL: "przyjaciele", EN: "friends", DE: "freunde", HU: "baratok" },
  baratok: { PL: "przyjaciele", EN: "friends", DE: "freunde", HU: "baratok" },
  kontakt: { PL: "kontakt", EN: "contact", DE: "kontakt", HU: "kapcsolat" },
  contact: { PL: "kontakt", EN: "contact", DE: "kontakt", HU: "kapcsolat" },
  kapcsolat: { PL: "kontakt", EN: "contact", DE: "kontakt", HU: "kapcsolat" },
};

export default function Page() {
  const [language, setLanguage] = useState<Language>(DEFAULT_LANGUAGE);
  const [t, setT] = useState<Messages>(() => getInitialPolishTranslations());
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);

  useEffect(() => {
    let active = true;
    let currentLang = DEFAULT_LANGUAGE;
    let cookieTimer: number | undefined;

    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = params.get("lang")?.toUpperCase() as Language | null;
      if (urlLang && SUPPORTED_LANGUAGES.includes(urlLang)) {
        currentLang = urlLang;
      } else {
        const savedLang = localStorage.getItem("roszada_lang") as Language | null;
        if (savedLang && SUPPORTED_LANGUAGES.includes(savedLang)) {
          currentLang = savedLang;
        }
      }

      if (currentLang !== DEFAULT_LANGUAGE) {
        setLanguage(currentLang);
        loadClientTranslations(currentLang).then((dict) => {
          if (active) setT(dict);
        });
      }

      const consent = localStorage.getItem("roszada_consent");
      if (!consent) {
        cookieTimer = window.setTimeout(() => {
          if (active) setCookieSettingsOpen(true);
        }, 400);
      }

      if (window.location.hash) {
        const rawHash = window.location.hash.replace("#", "").toLowerCase();
        const translation = HASH_TRANSLATIONS[rawHash];
        const targetId = translation ? translation[currentLang] : rawHash;
        window.setTimeout(() => {
          const targetEl = document.getElementById(targetId) || document.getElementById(rawHash);
          if (targetEl) targetEl.scrollIntoView({ behavior: "smooth" });
        }, 150);
      }
    } catch {}

    return () => {
      active = false;
      if (cookieTimer) window.clearTimeout(cookieTimer);
    };
  }, []);

  const handleLanguageChange = async (newLang: Language) => {
    setLanguage(newLang);
    const dict = await loadClientTranslations(newLang);
    setT(dict);
    try {
      localStorage.setItem("roszada_lang", newLang);
      const url = new URL(window.location.href);
      if (newLang === "PL") url.searchParams.delete("lang");
      else url.searchParams.set("lang", newLang.toLowerCase());
      if (url.hash) {
        const rawHash = url.hash.replace("#", "").toLowerCase();
        const translation = HASH_TRANSLATIONS[rawHash];
        if (translation && translation[newLang]) url.hash = translation[newLang];
      }
      window.history.replaceState(null, "", url.toString());
    } catch {}
  };

  return (
    <main className="min-h-screen bg-background text-foreground transition-colors selection:bg-emerald-700 selection:text-white">
      <Header currentLanguage={language} onLanguageChange={handleLanguageChange} messages={t} />
      <HolidayBanner currentLanguage={language} />
      <HeroSection currentLanguage={language} messages={t} />
      <NewsSection currentLanguage={language} messages={t} />
      <SchoolsSection messages={t} />
      <VenuesSection messages={t} />
      <AnniversarySection currentLanguage={language} messages={t} />
      <TournamentsSection currentLanguage={language} messages={t} />
      <GallerySection messages={t} />
      <ParentsSection messages={t} />
      <PartnerSection messages={t} />
      <PartnerBanner messages={t} />
      <ContactSection messages={t} />
      <Footer messages={t} currentLanguage={language} onOpenCookieSettings={() => setCookieSettingsOpen(true)} />
      {cookieSettingsOpen && (
        <CookieBanner messages={t} isOpen={cookieSettingsOpen} onClose={() => setCookieSettingsOpen(false)} />
      )}
      <JubileeSpotlightModal currentLanguage={language} cookieBannerOpen={cookieSettingsOpen} />
      <ScrollToTop ariaLabel={t.scrollTopAria} />
    </main>
  );
}
