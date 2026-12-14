import { pl } from "./messages/pl";
import {
  DEFAULT_LANGUAGE,
  applyOrphanFix,
  type Language,
  type Messages,
} from "./translations";

const clientCache = new Map<Language, Messages>();

export function getInitialPolishTranslations(): Messages {
  const cached = clientCache.get(DEFAULT_LANGUAGE);
  if (cached) return cached;
  const processed = applyOrphanFix(pl);
  clientCache.set(DEFAULT_LANGUAGE, processed);
  return processed;
}

export async function loadClientTranslations(lang: Language): Promise<Messages> {
  if (lang === "PL") return getInitialPolishTranslations();
  const cached = clientCache.get(lang);
  if (cached) return cached;

  let raw: Messages;
  if (lang === "EN") {
    raw = (await import("./messages/en")).en as unknown as Messages;
  } else if (lang === "DE") {
    raw = (await import("./messages/de")).de as unknown as Messages;
  } else {
    raw = (await import("./messages/hu")).hu as unknown as Messages;
  }

  const processed = applyOrphanFix(raw);
  clientCache.set(lang, processed);
  return processed;
}
