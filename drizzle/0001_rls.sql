-- RLS auf allen Tabellen aktivieren, KEINE Policies: Zugriff über PostgREST/anon-Key ist damit gesperrt.
-- Die App greift nur serverseitig per Postgres-Verbindung (Rolle postgres, umgeht RLS) zu.
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "invite_codes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "game_rounds" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pending_wins" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "auth_attempts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "activity_events" ENABLE ROW LEVEL SECURITY;
