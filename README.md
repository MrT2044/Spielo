# Spielgeld-Casino

Privates Web-Casino mit **Spielgeld** für eine kleine Freundesgruppe. 3 Spielautomaten (Früchte-Feuer, Codex des Jaguars,
Glücks-Wilds) + europäisches Roulette, Karten-Risiko und Risikoleiter, Rettungs-Freispiele, Rangliste, Statistik.

> Nur Spielgeld – keine Einzahlung, keine Auszahlung, kein Echtgeld.

## Lokal starten

```bash
npm install
cp .env.example .env.local   # Werte eintragen (siehe unten)
npm run db:migrate           # Tabellen + RLS anlegen (nutzt DATABASE_URL_DIRECT)
npm run invite:create -- --uses 5
npm run dev                  # http://localhost:3000
```

Tests: `npm test` · RTP-Simulation: `npm run sim` (oder `npm run sim -- book --spins 1000000`)

## Umgebungsvariablen

| Variable | Wo | Inhalt |
|---|---|---|
| `DATABASE_URL` | lokal + Vercel | Supabase → **Connect** → *Transaction pooler* (Port 6543), Passwort eintragen |
| `DATABASE_URL_DIRECT` | nur lokal | *Session pooler* (Port 5432) – für Migrationen |
| `APP_ORIGIN` | lokal + Vercel | `http://localhost:3000` bzw. `https://<projekt>.vercel.app` (exakt, ohne `/` am Ende) |
| `ADMIN_USERNAMES` | lokal + Vercel | z. B. `niklas` – wer so heißt, wird bei der Registrierung Admin |
| `CRON_SECRET` | Vercel | langer Zufallsstring (Vercel schickt ihn beim Cron als Bearer-Token) |

Das DB-Passwort steht nirgends im Code. Falls unbekannt: Supabase → Project Settings → Database → *Reset database password*.

## Deployment (Vercel Hobby + Supabase Free)

1. Repo auf GitHub (privat).
2. Vercel → *Add New Project* → Repo importieren (Framework: Next.js).
3. Environment Variables setzen (Tabelle oben, ohne `DATABASE_URL_DIRECT`) → *Deploy*.
4. Nach dem ersten Deploy `APP_ORIGIN` auf die echte Vercel-URL setzen und neu deployen.
5. Mit dem Einladungscode als Admin registrieren, weitere Codes unter `/admin` erzeugen.
6. `vercel.json` enthält einen täglichen Cron auf `/api/cron/keepalive` → Supabase Free pausiert das Projekt nicht.

## Sicherheit (Kurzfassung)

- Zufall, Gewinne, Kontostand und Risiko laufen **nur auf dem Server**; Kontostand nur in Transaktionen mit Row-Lock.
- Eigenes Auth (bcrypt, gehashte Session-Tokens, Recovery-Code), Rate-Limits, Origin-Check bei POST.
- Supabase: RLS auf allen Tabellen **ohne Policies** → über den öffentlichen API-Key ist nichts lesbar.
