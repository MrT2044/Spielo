import { timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db/client";
import { fail, ok } from "@/lib/http";

/** Täglicher Vercel-Cron: hält das Supabase-Free-Projekt aktiv. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const got = req.headers.get("authorization") ?? "";
  const want = `Bearer ${secret}`;
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  if (!secret || a.length !== b.length || !timingSafeEqual(a, b)) return fail("UNAUTHORIZED", "Nicht erlaubt.", 401);
  await sql`select 1`;
  // Gelegentliches Aufräumen alter Rate-Limit-Einträge
  await sql`delete from auth_attempts where created_at < now() - interval '1 day'`;
  return ok({ ok: true });
}
