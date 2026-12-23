import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { neonQuery } from "@/lib/db/neon";
import { requireAdmin } from "@/lib/auth/session";

export interface TournamentRow {
  id: number;
  slug: string;
  title: string;
  title_en?: string | null;
  title_de?: string | null;
  title_hu?: string | null;
  category: string;
  tag: string;
  tag_en?: string | null;
  tag_de?: string | null;
  tag_hu?: string | null;
  day: string;
  month: string;
  year: string;
  location: string;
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
  is_featured: boolean;
  event_date?: string | null;
  end_date?: string | null;
  is_archived: boolean;
  created_at?: string;
  updated_at?: string;
}

function parsePositiveInt(raw: unknown): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function isIsoDate(raw: unknown): raw is string {
  return typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw);
}

function normalizeOptionalText(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isSafeSingleUrl(raw: string, allowMailto: boolean): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#") && allowMailto) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return true;
    if (allowMailto && parsed.protocol === "mailto:") return true;
    return false;
  } catch {
    return false;
  }
}

function sanitizeRegistrationUrls(raw: unknown): {
  valid: boolean;
  value: string | null;
} {
  if (raw === null || raw === undefined || raw === "") {
    return { valid: true, value: null };
  }
  if (typeof raw !== "string") {
    return { valid: false, value: null };
  }
  const parts = raw
    .split("|")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return { valid: true, value: null };
  }
  for (const part of parts) {
    if (!isSafeSingleUrl(part, true)) {
      return { valid: false, value: null };
    }
  }
  return { valid: true, value: parts.join(" | ") };
}

function isSafeImageUrl(raw: unknown): boolean {
  if (raw === null || raw === undefined || raw === "") return true;
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (/^data:image\/(avif|webp|png|jpeg);base64,/i.test(trimmed)) return true;
  return isSafeSingleUrl(trimmed, false);
}

function resolveDatePair(
  rawStart: unknown,
  rawEnd: unknown,
): { valid: boolean; eventDate: string | null; endDate: string | null } {
  const startEmpty = rawStart === null || rawStart === undefined || rawStart === "";
  const endEmpty = rawEnd === null || rawEnd === undefined || rawEnd === "";

  if (!startEmpty && !isIsoDate(rawStart)) {
    return { valid: false, eventDate: null, endDate: null };
  }
  if (!endEmpty && !isIsoDate(rawEnd)) {
    return { valid: false, eventDate: null, endDate: null };
  }

  const eventDate = startEmpty ? null : (rawStart as string);
  const endDate = endEmpty ? eventDate : (rawEnd as string);

  if (eventDate && endDate && endDate < eventDate) {
    return { valid: true, eventDate, endDate: eventDate };
  }

  return { valid: true, eventDate, endDate };
}

const RETURNING_COLUMNS = `
  id,
  slug,
  title,
  title_en,
  title_de,
  title_hu,
  category,
  tag,
  tag_en,
  tag_de,
  tag_hu,
  day,
  month,
  year,
  location,
  location_en,
  location_de,
  location_hu,
  judge,
  pace,
  rounds,
  entry_fee,
  registration_url,
  regulations_markdown,
  regulations_markdown_en,
  regulations_markdown_de,
  regulations_markdown_hu,
  image,
  is_featured,
  TO_CHAR(event_date, 'YYYY-MM-DD') as event_date,
  TO_CHAR(end_date, 'YYYY-MM-DD') as end_date,
  COALESCE(is_archived, false) as is_archived,
  created_at,
  updated_at
`;

// GET: Pobiera wszystkie turnieje z bazy Neon (chronologicznie)
export async function GET() {
  try {
    const rows = await neonQuery<TournamentRow>(`
      SELECT
        ${RETURNING_COLUMNS}
      FROM roszada_tournaments
      ORDER BY COALESCE(event_date, DATE '1900-01-01') DESC, id DESC
    `);

    return NextResponse.json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (err: unknown) {
    console.error("API GET tournaments error:", err);
    return NextResponse.json(
      { success: false, error: "Nie udało się pobrać turniejów." },
      { status: 500 },
    );
  }
}

// POST: Dodaje nowy turniej do bazy Neon
export async function POST(request: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const body = await request.json();

    if (!body.title || !body.day || !body.month || !body.location) {
      return NextResponse.json(
        {
          success: false,
          error: "Tytuł, data (dzień, miesiąc) oraz lokalizacja są wymagane.",
        },
        { status: 400 },
      );
    }

    const regUrlCheck = sanitizeRegistrationUrls(body.registration_url);
    if (!regUrlCheck.valid) {
      return NextResponse.json(
        {
          success: false,
          error: "Nieprawidłowy adres URL rejestracji.",
        },
        { status: 400 },
      );
    }

    if (!isSafeImageUrl(body.image)) {
      return NextResponse.json(
        {
          success: false,
          error: "Nieprawidłowy adres URL grafiki turnieju.",
        },
        { status: 400 },
      );
    }

    const dateCheck = resolveDatePair(body.event_date, body.end_date);
    if (!dateCheck.valid) {
      return NextResponse.json(
        {
          success: false,
          error: "Nieprawidłowy format daty (oczekiwano RRRR-MM-DD).",
        },
        { status: 400 },
      );
    }

    const currentYear = String(new Date().getFullYear());
    const yearValue =
      (typeof body.year === "string" && body.year.trim()) ||
      (dateCheck.eventDate ? dateCheck.eventDate.slice(0, 4) : currentYear);

    const slug =
      (typeof body.slug === "string" && body.slug.trim()) ||
      String(body.title)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "") + `-${randomBytes(3).toString("hex")}`;

    const inserted = await neonQuery<TournamentRow>(
      `
      INSERT INTO roszada_tournaments (
        slug, title, category, tag, day, month, year, location, judge,
        pace, rounds, entry_fee, registration_url, regulations_markdown,
        image, is_featured, event_date, end_date, is_archived,
        title_en, title_de, title_hu,
        location_en, location_de, location_hu,
        tag_en, tag_de, tag_hu,
        regulations_markdown_en, regulations_markdown_de, regulations_markdown_hu
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16, $17::date, $18::date, $19,
        $20, $21, $22,
        $23, $24, $25,
        $26, $27, $28,
        $29, $30, $31
      )
      RETURNING ${RETURNING_COLUMNS}
    `,
      [
        slug,
        body.title,
        body.category || "memorial",
        body.tag || "TURNIEJ",
        body.day,
        body.month,
        yearValue,
        body.location,
        body.judge || null,
        body.pace || null,
        body.rounds || null,
        body.entry_fee || null,
        regUrlCheck.value,
        body.regulations_markdown || null,
        body.image || null,
        Boolean(body.is_featured),
        dateCheck.eventDate,
        dateCheck.endDate,
        Boolean(body.is_archived),
        normalizeOptionalText(body.title_en),
        normalizeOptionalText(body.title_de),
        normalizeOptionalText(body.title_hu),
        normalizeOptionalText(body.location_en),
        normalizeOptionalText(body.location_de),
        normalizeOptionalText(body.location_hu),
        normalizeOptionalText(body.tag_en),
        normalizeOptionalText(body.tag_de),
        normalizeOptionalText(body.tag_hu),
        normalizeOptionalText(body.regulations_markdown_en),
        normalizeOptionalText(body.regulations_markdown_de),
        normalizeOptionalText(body.regulations_markdown_hu),
      ],
    );

    return NextResponse.json({
      success: true,
      message: "Turniej został pomyślnie dodany.",
      data: inserted[0],
    });
  } catch (err: unknown) {
    console.error("API POST tournaments error:", err);
    return NextResponse.json(
      { success: false, error: "Błąd podczas dodawania turnieju." },
      { status: 500 },
    );
  }
}

// PUT: Aktualizuje istniejący turniej i regulamin w bazie Neon
export async function PUT(request: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsedId = parsePositiveInt(body.id);

    if (!parsedId) {
      return NextResponse.json(
        { success: false, error: "Nieprawidłowe lub brakujące ID turnieju." },
        { status: 400 },
      );
    }

    if (!body.title || !body.day || !body.month || !body.location) {
      return NextResponse.json(
        {
          success: false,
          error: "Tytuł, data (dzień, miesiąc) oraz lokalizacja są wymagane.",
        },
        { status: 400 },
      );
    }

    const regUrlCheck = sanitizeRegistrationUrls(body.registration_url);
    if (!regUrlCheck.valid) {
      return NextResponse.json(
        {
          success: false,
          error: "Nieprawidłowy adres URL rejestracji.",
        },
        { status: 400 },
      );
    }

    if (!isSafeImageUrl(body.image)) {
      return NextResponse.json(
        {
          success: false,
          error: "Nieprawidłowy adres URL grafiki turnieju.",
        },
        { status: 400 },
      );
    }

    const dateCheck = resolveDatePair(body.event_date, body.end_date);
    if (!dateCheck.valid) {
      return NextResponse.json(
        {
          success: false,
          error: "Nieprawidłowy format daty (oczekiwano RRRR-MM-DD).",
        },
        { status: 400 },
      );
    }

    const currentYear = String(new Date().getFullYear());
    const yearValue =
      (typeof body.year === "string" && body.year.trim()) ||
      (dateCheck.eventDate ? dateCheck.eventDate.slice(0, 4) : currentYear);

    const updated = await neonQuery<TournamentRow>(
      `
      UPDATE roszada_tournaments SET
        title = $1,
        category = $2,
        tag = $3,
        day = $4,
        month = $5,
        year = $6,
        location = $7,
        judge = $8,
        pace = $9,
        rounds = $10,
        entry_fee = $11,
        registration_url = $12,
        regulations_markdown = $13,
        image = $14,
        is_featured = $15,
        event_date = $16::date,
        end_date = $17::date,
        is_archived = $18,
        title_en = $19,
        title_de = $20,
        title_hu = $21,
        location_en = $22,
        location_de = $23,
        location_hu = $24,
        tag_en = $25,
        tag_de = $26,
        tag_hu = $27,
        regulations_markdown_en = $28,
        regulations_markdown_de = $29,
        regulations_markdown_hu = $30,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $31
      RETURNING ${RETURNING_COLUMNS}
    `,
      [
        body.title,
        body.category || "memorial",
        body.tag || "TURNIEJ",
        body.day,
        body.month,
        yearValue,
        body.location,
        body.judge || null,
        body.pace || null,
        body.rounds || null,
        body.entry_fee || null,
        regUrlCheck.value,
        body.regulations_markdown || null,
        body.image || null,
        Boolean(body.is_featured),
        dateCheck.eventDate,
        dateCheck.endDate,
        Boolean(body.is_archived),
        normalizeOptionalText(body.title_en),
        normalizeOptionalText(body.title_de),
        normalizeOptionalText(body.title_hu),
        normalizeOptionalText(body.location_en),
        normalizeOptionalText(body.location_de),
        normalizeOptionalText(body.location_hu),
        normalizeOptionalText(body.tag_en),
        normalizeOptionalText(body.tag_de),
        normalizeOptionalText(body.tag_hu),
        normalizeOptionalText(body.regulations_markdown_en),
        normalizeOptionalText(body.regulations_markdown_de),
        normalizeOptionalText(body.regulations_markdown_hu),
        parsedId,
      ],
    );

    if (updated.length === 0) {
      return NextResponse.json(
        { success: false, error: "Nie znaleziono turnieju o podanym ID." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Turniej i regulamin zostały zaktualizowane w bazie.",
      data: updated[0],
    });
  } catch (err: unknown) {
    console.error("API PUT tournaments error:", err);
    return NextResponse.json(
      { success: false, error: "Błąd podczas aktualizacji turnieju." },
      { status: 500 },
    );
  }
}

// DELETE: Usuwa turniej z bazy Neon
export async function DELETE(request: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const parsedId = parsePositiveInt(searchParams.get("id"));
    if (!parsedId) {
      return NextResponse.json(
        { success: false, error: "Wymagane poprawne ID turnieju." },
        { status: 400 },
      );
    }

    await neonQuery("DELETE FROM roszada_tournaments WHERE id = $1", [parsedId]);

    return NextResponse.json({
      success: true,
      message: "Turniej został usunięty z bazy.",
    });
  } catch (err: unknown) {
    console.error("API DELETE tournaments error:", err);
    return NextResponse.json(
      { success: false, error: "Błąd podczas usuwania turnieju." },
      { status: 500 },
    );
  }
}