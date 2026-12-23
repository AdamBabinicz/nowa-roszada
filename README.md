# UKS Roszada Radom

Oficjalna strona internetowa klubu szachowego **UKS Roszada Radom** (`https://roszada.radom.pl`).

## Stack

- **Next.js 16** (App Router, Turbopack), **React 19**, **TypeScript 5.7** (`strict: true`)
- **Tailwind CSS v4**, `lucide-react`, `next-themes`
- **Neon PostgreSQL** (HTTP SQL API)
- **Playwright** + **Axe-core** (E2E, WCAG 2.1 A/AA, SEO, nagłówki bezpieczeństwa)

## Funkcje

- Wielojęzyczność: **PL / EN / DE / HU** (słowniki `lib/messages/*.ts` oraz pola `_en/_de/_hu` w Neon dla aktualności, galerii i turniejów)
- **Kalendarium i automatyczne archiwum turniejów** (rollover 2027+, filtr lat, deep-link `?turniej=<slug>`)
- **Panel administratora `/admin`** (aktualności, turnieje z regulaminami i archiwum, galeria) z HMAC-SHA256 + `scrypt` i rate limitingiem
- **Dynamiczne obliczenia rocznicowe** (`lib/anniversary.ts`, od `2006` r. w strefie `Europe/Warsaw`)
- **RODO / Google Consent Mode v2**, SEO (`sitemap.ts` z `alternates.languages`, JSON-LD, `robots.txt`), `Content-Security-Policy`

## Zmienne środowiskowe

Skopiuj `.env.example` do `.env.local` i uzupełnij wartości (nigdy nie commituj sekretów):

- `NEXT_PUBLIC_SITE_URL` — publiczny adres serwisu
- `NEXT_PUBLIC_SITE_UPDATED_AT` — data aktualizacji w `sitemap.xml`
- `NEXT_PUBLIC_GA_ID` — opcjonalny identyfikator GA4
- `DATABASE_URL` — połączenie do bazy Neon PostgreSQL
- `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET` — dostęp do `/admin`

## Współdzielona baza Neon

Baza Neon jest współdzielona z innym projektem. Ten projekt korzysta wyłącznie z tabel:

- `roszada_news`
- `roszada_tournaments`
- `roszada_gallery`
- `site_counter`

Nie modyfikuj ani nie usuwaj pozostałych tabel (`documents`, `education_materials`, `gallery_items`, `narratives`, `resources`, `timeline_events`).

## Uruchomienie i testy

    pnpm install
    pnpm dev
    $env:NO_LOCAL_DB="1"; pnpm exec tsc --noEmit; if ($LASTEXITCODE -eq 0) { pnpm run build }; if ($LASTEXITCODE -eq 0) { pnpm exec playwright test }