# Spielgeld-Casino

Privates Web-Casino mit **Spielgeld** für ~3 Freunde. Deutsch. Next.js 16 (App Router) auf Vercel, Postgres auf Supabase.
@AGENTS.md (Next.js 16: Middleware heißt jetzt `proxy.ts`; Doku in `node_modules/next/dist/docs/`).

## Harte Regeln
1. Nur Spielgeld: keine Zahlungen, kein Kauf, keine Auszahlung. Footer-Hinweis auf jeder Seite.
2. Keine fremden Marken/Assets/Namen echter Automaten. Alle Grafiken eigene SVGs, Sounds per Web Audio synthetisiert.
3. Alles Geldrelevante (RNG, Gewinne, Kontostand, Risiko) **nur auf dem Server**. Client zeigt nur an.
4. Kontostand nur in Transaktionen mit Row-Lock (`withUserLock`). Beträge = Integer-Cent, nie Float.
5. Minimale Dependencies – neue Pakete nur mit Begründung.
6. Diese Datei kompakt halten (< 150 Zeilen). Keine Logs/Changelogs/erledigten Aufgaben.

## Stack
Next.js + TS strict, Tailwind 4, Drizzle ORM + postgres.js, zod, bcryptjs, vitest, tsx. Kein Supabase-Auth/-Client.

## Befehle
- `npm run dev` / `build` / `lint`
- `npm test` (vitest) – gezielt: `npx vitest run src/games/slots`
- `npm run db:generate` → Migration aus `src/lib/db/schema.ts` nach `drizzle/`
- `npm run db:migrate` → nutzt `DATABASE_URL_DIRECT`
- `npm run sim` → RTP-Simulation · `npm run invite:create -- --uses 5`

## Struktur
- `src/games/` reine Spiellogik (keine DB, kein React), `Rng` injizierbar → testbar
- `src/server/` Services: Transaktionen + Logging (`wallet.ts` = `withUserLock`, `collectPending`)
- `src/app/api/` Route Handler: zod-Validierung, Session, Origin-Check, ruft Service
- `src/lib/` db, auth, money, rng, http (Fehlerformat), config (alle Konstanten)
- `src/components/` UI; `symbols/` eigene SVG-Symbole
- `drizzle/` Migrationen (inkl. RLS-Migration)

## Konventionen
- Fehlerformat: `{ error: { code, message } }`, Messages auf Deutsch.
- Dateien mit DB/Secrets: `import "server-only"`.
- Alle POST/PATCH: `checkOrigin(req)` + zod.
- Supabase: RLS auf allen Tabellen **ohne Policies** (Zugriff nur serverseitig per Postgres-Verbindung).
- DB-Client: `prepare: false` (Transaction Pooler), kleiner Pool.
- Spiel-Antworten enthalten immer neuen Kontostand + offenen Gewinn.

## Social später erweitern
`activity_events` + `server/activity-service.ts` (`recordEvent`). Später: `friendships`-Tabelle, Feed via
Supabase Realtime oder Polling, Credits verschenken nur mit `withUserLock` auf beiden Konten (feste Lock-Reihenfolge nach id).
