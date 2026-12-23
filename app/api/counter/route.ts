import { NextResponse } from "next/server";
import { neonQuery } from "@/lib/db/neon";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

// Dotychczasowa liczba odwiedzin z dawnej strony klubu
const INITIAL_COUNT = 12450;

const COUNTER_FLOOD_NAMESPACE = "api_counter_flood";
const COUNTER_FLOOD_LIMIT = 15;
const COUNTER_WINDOW_MS = 60 * 1000;

const COUNTER_DEDUP_NAMESPACE = "api_counter_dedup";
const COUNTER_DEDUP_LIMIT = 1;

// Pomocnicza flaga, aby nie sprawdzać CREATE TABLE przy każdym pojedynczym zapytaniu
let isTableInitialized = false;

async function ensureTable(): Promise<void> {
  if (isTableInitialized) return;

  await neonQuery(`
    CREATE TABLE IF NOT EXISTS site_counter (
      id VARCHAR(50) PRIMARY KEY,
      count BIGINT NOT NULL DEFAULT ${INITIAL_COUNT},
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);

  isTableInitialized = true;
}

async function getStoredCounter(): Promise<number> {
  try {
    await ensureTable();

    const rows = await neonQuery<{ count: string | number }>(
      `SELECT count FROM site_counter WHERE id = 'visits' LIMIT 1;`,
    );

    if (rows.length > 0 && rows[0].count !== undefined) {
      return Number(rows[0].count);
    }

    await neonQuery(
      `INSERT INTO site_counter (id, count)
       VALUES ('visits', $1)
       ON CONFLICT (id) DO NOTHING;`,
      [INITIAL_COUNT],
    );

    return INITIAL_COUNT;
  } catch (error) {
    console.error("Błąd podczas odczytu licznika z bazy Neon:", error);
    return INITIAL_COUNT;
  }
}

async function incrementCounter(): Promise<number> {
  try {
    await ensureTable();

    const rows = await neonQuery<{ count: string | number }>(
      `INSERT INTO site_counter (id, count)
       VALUES ('visits', $1)
       ON CONFLICT (id)
       DO UPDATE SET count = site_counter.count + 1, updated_at = NOW()
       RETURNING count;`,
      [INITIAL_COUNT + 1],
    );

    if (rows.length > 0 && rows[0].count !== undefined) {
      return Number(rows[0].count);
    }

    return INITIAL_COUNT;
  } catch (error) {
    console.error("Błąd podczas zwiększania licznika w bazie Neon:", error);
    return INITIAL_COUNT;
  }
}

/**
 * GET: Pobranie aktualnego stanu licznika (np. przy pierwszym renderze)
 */
export async function GET() {
  const count = await getStoredCounter();
  return NextResponse.json(
    { count },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
}

/**
 * POST: Odnotowanie nowej wizyty (zwiększenie o 1 w bazie Neon)
 */
export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const floodCheck = checkRateLimit(
    COUNTER_FLOOD_NAMESPACE,
    clientIp,
    COUNTER_FLOOD_LIMIT,
    COUNTER_WINDOW_MS,
  );

  if (!floodCheck.allowed) {
    return NextResponse.json(
      { error: "Zbyt wiele zapytań do licznika." },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "Retry-After": String(floodCheck.retryAfterSeconds),
        },
      },
    );
  }

  const dedupCheck = checkRateLimit(
    COUNTER_DEDUP_NAMESPACE,
    clientIp,
    COUNTER_DEDUP_LIMIT,
    COUNTER_WINDOW_MS,
  );

  if (!dedupCheck.allowed) {
    const count = await getStoredCounter();
    return NextResponse.json(
      { count },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "X-Counter-Dedup": "1",
        },
      },
    );
  }

  const count = await incrementCounter();
  return NextResponse.json(
    { count },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
}