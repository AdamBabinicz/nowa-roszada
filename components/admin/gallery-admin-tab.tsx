"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Edit2,
  Eye,
  EyeOff,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import type { GalleryPhoto, GalleryRow } from "@/app/api/gallery/route";

type EditLang = "pl" | "en" | "de" | "hu";

interface LocalizedFields {
  title: string;
  count: string;
  caption: string;
  author: string;
  license: string;
}

const LANG_OPTIONS: Array<{ code: EditLang; label: string }> = [
  { code: "pl", label: "PL" },
  { code: "en", label: "EN" },
  { code: "de", label: "DE" },
  { code: "hu", label: "HU" },
];

const EMPTY_LOCALIZED: Record<EditLang, LocalizedFields> = {
  pl: { title: "", count: "", caption: "", author: "", license: "" },
  en: { title: "", count: "", caption: "", author: "", license: "" },
  de: { title: "", count: "", caption: "", author: "", license: "" },
  hu: { title: "", count: "", caption: "", author: "", license: "" },
};

interface GalleryAdminTabProps {
  onNotice: (type: "success" | "error", text: string) => void;
  onSessionExpired: () => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function GalleryAdminTab({
  onNotice,
  onSessionExpired,
}: GalleryAdminTabProps) {
  const [items, setItems] = useState<GalleryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [editLang, setEditLang] = useState<EditLang>("pl");

  const [eventDate, setEventDate] = useState<string>(() => getTodayIso());
  const [year, setYear] = useState<string>(() =>
    String(new Date().getFullYear()),
  );
  const [categoryIndex, setCategoryIndex] = useState<number>(0);
  const [isPublished, setIsPublished] = useState<boolean>(true);
  const [coverImage, setCoverImage] = useState<string>("");
  const [localized, setLocalized] =
    useState<Record<EditLang, LocalizedFields>>(EMPTY_LOCALIZED);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [newPhotoUrl, setNewPhotoUrl] = useState<string>("");
  const [newPhotoCaption, setNewPhotoCaption] = useState<string>("");

  const fetchGallery = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/gallery?all=1");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setItems(json.data);
      } else {
        onNotice("error", json.error || "Błąd pobierania galerii.");
      }
    } catch {
      onNotice("error", "Błąd połączenia z API galerii.");
    } finally {
      setLoading(false);
    }
  }, [onNotice]);

  useEffect(() => {
    void fetchGallery();
  }, [fetchGallery]);

  const resetForm = () => {
    const today = getTodayIso();
    setEditingId(null);
    setEditLang("pl");
    setEventDate(today);
    setYear(today.slice(0, 4));
    setCategoryIndex(0);
    setIsPublished(true);
    setCoverImage("");
    setLocalized(EMPTY_LOCALIZED);
    setPhotos([]);
    setNewPhotoUrl("");
    setNewPhotoCaption("");
  };

  const startEditing = (row: GalleryRow) => {
    setEditingId(row.id);
    setEditLang("pl");
    setEventDate(row.event_date ? String(row.event_date).slice(0, 10) : getTodayIso());
    setYear(row.year || String(new Date().getFullYear()));
    setCategoryIndex(Number.isInteger(Number(row.category_index)) ? Number(row.category_index) : 0);
    setIsPublished(row.is_published !== false);
    setCoverImage(row.image || "");
    setLocalized({
      pl: {
        title: row.title_pl || "",
        count: row.count_pl || "",
        caption: row.caption_pl || "",
        author: row.author_pl || "",
        license: row.license_pl || "",
      },
      en: {
        title: row.title_en || "",
        count: row.count_en || "",
        caption: row.caption_en || "",
        author: row.author_en || "",
        license: row.license_en || "",
      },
      de: {
        title: row.title_de || "",
        count: row.count_de || "",
        caption: row.caption_de || "",
        author: row.author_de || "",
        license: row.license_de || "",
      },
      hu: {
        title: row.title_hu || "",
        count: row.count_hu || "",
        caption: row.caption_hu || "",
        author: row.author_hu || "",
        license: row.license_hu || "",
      },
    });
    setPhotos(Array.isArray(row.photos) ? row.photos.map((p) => ({ ...p })) : []);
    setNewPhotoUrl("");
    setNewPhotoCaption("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateLocalized = (field: keyof LocalizedFields, value: string) => {
    setLocalized((prev) => ({
      ...prev,
      [editLang]: {
        ...prev[editLang],
        [field]: value,
      },
    }));
  };

  const hasLangContent = (code: EditLang): boolean => {
    const f = localized[code];
    return Boolean(f.title.trim() || f.caption.trim() || f.count.trim());
  };

  const handleAddPhoto = () => {
    const trimmed = newPhotoUrl.trim();
    if (!trimmed) return;
    setPhotos((prev) => [
      ...prev,
      {
        url: trimmed,
        caption_pl: newPhotoCaption.trim() || undefined,
      },
    ]);
    setNewPhotoUrl("");
    setNewPhotoCaption("");
  };

  const handleMovePhoto = (index: number, delta: -1 | 1) => {
    setPhotos((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handlePhotoCaptionChange = (index: number, value: string) => {
    const key = `caption_${editLang}` as keyof GalleryPhoto;
    setPhotos((prev) =>
      prev.map((photo, idx) =>
        idx === index ? { ...photo, [key]: value || undefined } : photo,
      ),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coverImage.trim() || !localized.pl.title.trim() || !localized.pl.caption.trim()) {
      onNotice(
        "error",
        "Uzupełnij adres okładki, polski tytuł oraz polski opis fotoreportażu.",
      );
      return;
    }

    try {
      setLoading(true);
      const effectiveYear =
        year.trim() || (eventDate ? eventDate.slice(0, 4) : String(new Date().getFullYear()));

      const payload = {
        id: editingId || undefined,
        event_date: eventDate,
        year: effectiveYear,
        category_index: categoryIndex,
        is_published: isPublished,
        image: coverImage.trim(),
        photos,
        title_pl: localized.pl.title.trim(),
        title_en: localized.en.title.trim() || null,
        title_de: localized.de.title.trim() || null,
        title_hu: localized.hu.title.trim() || null,
        count_pl: localized.pl.count.trim() || effectiveYear,
        count_en: localized.en.count.trim() || null,
        count_de: localized.de.count.trim() || null,
        count_hu: localized.hu.count.trim() || null,
        caption_pl: localized.pl.caption.trim(),
        caption_en: localized.en.caption.trim() || null,
        caption_de: localized.de.caption.trim() || null,
        caption_hu: localized.hu.caption.trim() || null,
        author_pl: localized.pl.author.trim() || null,
        author_en: localized.en.author.trim() || null,
        author_de: localized.de.author.trim() || null,
        author_hu: localized.hu.author.trim() || null,
        license_pl: localized.pl.license.trim() || null,
        license_en: localized.en.license.trim() || null,
        license_de: localized.de.license.trim() || null,
        license_hu: localized.hu.license.trim() || null,
      };

      const res = await fetch("/api/gallery", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (res.status === 401) {
        onSessionExpired();
        onNotice("error", json.error || "Sesja wygasła. Zaloguj się ponownie.");
        return;
      }

      if (!res.ok || !json.success) {
        onNotice("error", json.error || "Błąd zapisu fotoreportażu.");
        return;
      }

      onNotice(
        "success",
        editingId
          ? "Fotoreportaż został zaktualizowany."
          : "Fotoreportaż został dodany do galerii.",
      );
      resetForm();
      await fetchGallery();
    } catch {
      onNotice("error", "Błąd sieci podczas zapisu fotoreportażu.");
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePublished = async (row: GalleryRow) => {
    try {
      setLoading(true);
      const nextPublished = !row.is_published;
      const res = await fetch("/api/gallery", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...row,
          is_published: nextPublished,
        }),
      });
      const json = await res.json();

      if (res.status === 401) {
        onSessionExpired();
        onNotice("error", json.error || "Sesja wygasła. Zaloguj się ponownie.");
        return;
      }

      if (!res.ok || !json.success) {
        onNotice("error", json.error || "Nie udało się zmienić widoczności.");
        return;
      }

      setItems((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, is_published: nextPublished } : item,
        ),
      );
      if (editingId === row.id) {
        setIsPublished(nextPublished);
      }
      onNotice(
        "success",
        nextPublished
          ? "Fotoreportaż opublikowany."
          : "Fotoreportaż ukryty (szkic).",
      );
    } catch {
      onNotice("error", "Błąd połączenia z API galerii.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDelete = async (id: number) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/gallery?id=${id}`, { method: "DELETE" });
      const json = await res.json();

      if (res.status === 401) {
        onSessionExpired();
        onNotice("error", json.error || "Sesja wygasła. Zaloguj się ponownie.");
        return;
      }

      if (!res.ok || !json.success) {
        onNotice("error", json.error || "Błąd usuwania fotoreportażu.");
        return;
      }

      setPendingDeleteId(null);
      if (editingId === id) resetForm();
      setItems((prev) => prev.filter((item) => item.id !== id));
      onNotice("success", "Fotoreportaż został usunięty.");
    } catch {
      onNotice("error", "Błąd sieci podczas usuwania fotoreportażu.");
    } finally {
      setLoading(false);
    }
  };

  const activeFields = localized[editLang];

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-12">
      <div
        className={`rounded-3xl border p-6 shadow-sm transition-colors sm:p-8 lg:col-span-7 ${
          editingId
            ? "border-amber-400 bg-amber-500/5 dark:border-amber-500/40"
            : "border-border/80 bg-card"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border/50 pb-4">
          <div>
            <span
              className={`text-[10px] font-bold tracking-widest uppercase ${
                editingId
                  ? "text-amber-700 dark:text-amber-400"
                  : "text-emerald-700 dark:text-emerald-400"
              }`}
            >
              {editingId ? "Edycja fotoreportażu" : "Nowy wpis galerii"}
            </span>
            <h2 className="text-lg font-bold text-foreground">
              {editingId
                ? `Edytujesz album #${editingId}`
                : "Dodaj fotoreportaż do galerii"}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:bg-accent"
            >
              <X className="h-3.5 w-3.5" />
              <span>Anuluj</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="rounded-2xl border border-border/60 bg-muted/20 p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {LANG_OPTIONS.map((opt) => {
                const active = editLang === opt.code;
                const filled = hasLangContent(opt.code);
                return (
                  <button
                    key={opt.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setEditLang(opt.code)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                      active
                        ? "bg-emerald-700 text-white shadow-xs"
                        : "border border-border/70 bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {filled && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          active ? "bg-amber-300" : "bg-emerald-600"
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            {editLang !== "pl" && (
              <p className="mt-2 text-[11px] text-muted-foreground">
                Tłumaczenie opcjonalne ({editLang.toUpperCase()}) — puste pola pokażą wersję polską.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-foreground">
                Data wydarzenia
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setEventDate(val);
                  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
                    setYear(val.slice(0, 4));
                  }
                }}
                className="mt-1.5 w-full rounded-xl border border-border/80 bg-background px-3 py-2 text-xs text-foreground focus:border-emerald-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground">
                Rok
              </label>
              <input
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2026"
                className="mt-1.5 w-full rounded-xl border border-border/80 bg-background px-3 py-2 text-xs text-foreground focus:border-emerald-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground">
                Kategoria (indeks)
              </label>
              <input
                type="number"
                min={0}
                value={categoryIndex}
                onChange={(e) => setCategoryIndex(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-border/80 bg-background px-3 py-2 text-xs text-foreground focus:border-emerald-600 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-foreground">
              Zdjęcie okładki (ścieżka /gallery/... lub URL https://) *
            </label>
            <input
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="/gallery/17.avif"
              className="mt-1.5 w-full rounded-xl border border-border/80 bg-background px-3.5 py-2 text-xs text-foreground focus:border-emerald-600 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-foreground">
              Tytuł ({editLang.toUpperCase()}){editLang === "pl" ? " *" : ""}
            </label>
            <input
              value={activeFields.title}
              onChange={(e) => updateLocalized("title", e.target.value)}
              placeholder={
                editLang === "pl"
                  ? "np. Turniej Jubileuszowy XX-lecia"
                  : localized.pl.title || "Opcjonalne tłumaczenie tytułu..."
              }
              className="mt-1.5 w-full rounded-xl border border-border/80 bg-background px-3.5 py-2 text-xs font-bold text-foreground focus:border-emerald-600 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-foreground">
              Opis ({editLang.toUpperCase()}){editLang === "pl" ? " *" : ""}
            </label>
            <textarea
              rows={3}
              value={activeFields.caption}
              onChange={(e) => updateLocalized("caption", e.target.value)}
              placeholder={
                editLang === "pl"
                  ? "Krótki opis wydarzenia lub kadru..."
                  : localized.pl.caption || "Opcjonalne tłumaczenie opisu..."
              }
              className="mt-1.5 w-full rounded-xl border border-border/80 bg-background p-3 text-xs leading-relaxed text-foreground focus:border-emerald-600 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-bold text-foreground">
                Etykieta / liczba ({editLang.toUpperCase()})
              </label>
              <input
                value={activeFields.count}
                onChange={(e) => updateLocalized("count", e.target.value)}
                placeholder="np. 5 zdjęć"
                className="mt-1 w-full rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs text-foreground focus:border-emerald-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-foreground">
                Autor ({editLang.toUpperCase()})
              </label>
              <input
                value={activeFields.author}
                onChange={(e) => updateLocalized("author", e.target.value)}
                placeholder="np. Archiwum klubu"
                className="mt-1 w-full rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs text-foreground focus:border-emerald-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-foreground">
                Licencja ({editLang.toUpperCase()})
              </label>
              <input
                value={activeFields.license}
                onChange={(e) => updateLocalized("license", e.target.value)}
                placeholder="np. CC BY-SA"
                className="mt-1 w-full rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs text-foreground focus:border-emerald-600 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Dodatkowe zdjęcia w albumie */}
          <div className="space-y-3 rounded-2xl border border-border/70 bg-muted/20 p-4">
            <div className="flex items-center justify-between">
              <h4 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Camera className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Zdjęcia w albumie ({photos.length})</span>
              </h4>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="/gallery/18.avif lub https://..."
                className="flex-1 rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs text-foreground focus:border-emerald-600 focus:outline-hidden"
              />
              <input
                value={newPhotoCaption}
                onChange={(e) => setNewPhotoCaption(e.target.value)}
                placeholder="Podpis PL (opcjonalny)"
                className="flex-1 rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs text-foreground focus:border-emerald-600 focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleAddPhoto}
                className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Dodaj</span>
              </button>
            </div>

            {photos.length > 0 && (
              <div className="space-y-2">
                {photos.map((photo, idx) => {
                  const captionKey = `caption_${editLang}` as keyof GalleryPhoto;
                  return (
                    <div
                      key={`${photo.url}-${idx}`}
                      className="flex flex-col gap-2 rounded-xl border border-border/60 bg-background p-2.5 sm:flex-row sm:items-center"
                    >
                      <span className="max-w-[180px] truncate text-[11px] font-mono text-muted-foreground">
                        {photo.url}
                      </span>
                      <input
                        value={String(photo[captionKey] || "")}
                        onChange={(e) => handlePhotoCaptionChange(idx, e.target.value)}
                        placeholder={`Podpis (${editLang.toUpperCase()})`}
                        className="flex-1 rounded-lg border border-border/70 bg-muted/20 px-2.5 py-1 text-[11px] text-foreground focus:border-emerald-600 focus:outline-hidden"
                      />
                      <div className="flex items-center gap-1 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => handleMovePhoto(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Przesuń wyżej"
                          className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-accent disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMovePhoto(idx, 1)}
                          disabled={idx === photos.length - 1}
                          aria-label="Przesuń niżej"
                          className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-accent disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          aria-label="Usuń zdjęcie z albumu"
                          className="cursor-pointer rounded-md p-1 text-red-600 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="rounded border-border text-emerald-700 focus:ring-emerald-600"
            />
            <span className="text-xs font-semibold text-foreground">
              Opublikowany (widoczny publicznie)
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold text-white shadow-md transition-all disabled:opacity-50 ${
              editingId
                ? "bg-amber-600 hover:bg-amber-700"
                : "bg-emerald-700 hover:bg-emerald-800"
            }`}
          >
            <Send className="h-3.5 w-3.5" />
            <span>
              {loading
                ? "Zapisywanie w Neon..."
                : editingId
                  ? "Zapisz zmiany fotoreportażu"
                  : "Dodaj fotoreportaż do Neon"}
            </span>
          </button>
        </form>
      </div>

      {/* Lista albumów z Neon */}
      <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm sm:p-8 lg:col-span-5">
        <div className="flex items-center justify-between border-b border-border/50 pb-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Galeria w bazie Neon ({items.length})
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Pobierane z tabeli roszada_gallery
            </span>
          </div>
          <button
            type="button"
            onClick={() => void fetchGallery()}
            className="cursor-pointer text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Odśwież
          </button>
        </div>

        <div className="mt-5 max-h-[700px] space-y-4 overflow-y-auto pr-1">
          {items.length === 0 && !loading && (
            <p className="py-8 text-center text-xs text-muted-foreground">
              Brak wpisów w galerii. Dodaj pierwszy po lewej stronie.
            </p>
          )}

          {items.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col gap-3 rounded-2xl border p-4 transition-colors ${
                editingId === item.id
                  ? "border-amber-500 bg-amber-500/10"
                  : "border-border/60 bg-muted/20 hover:border-border"
              }`}
            >
              <div className="flex items-start gap-3">
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.title_pl}
                    loading="lazy"
                    className="h-14 w-14 shrink-0 rounded-xl border border-border/60 object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                      {item.event_date}
                    </span>
                    {!item.is_published && (
                      <span className="rounded-md border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                        Szkic
                      </span>
                    )}
                    <span className="text-[10px] text-muted-foreground">
                      {Array.isArray(item.photos) ? item.photos.length : 0} zdj.
                    </span>
                  </div>
                  <h4 className="mt-1 line-clamp-2 text-xs font-bold text-foreground">
                    {item.title_pl}
                  </h4>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                    {item.caption_pl}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/40 pt-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleTogglePublished(item)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/10 disabled:opacity-50 dark:text-emerald-400"
                >
                  {item.is_published ? (
                    <>
                      <EyeOff className="h-3 w-3" />
                      <span>Ukryj</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3" />
                      <span>Opublikuj</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => startEditing(item)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-500/10 dark:text-amber-400"
                >
                  <Edit2 className="h-3 w-3" />
                  <span>Edytuj</span>
                </button>
                {pendingDeleteId === item.id ? (
                  <>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleConfirmDelete(item.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      <span>Potwierdź</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(null)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:bg-accent"
                    >
                      <span>Anuluj</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPendingDeleteId(item.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Usuń</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}