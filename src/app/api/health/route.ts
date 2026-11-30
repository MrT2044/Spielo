import { sql } from "@/lib/db/client";
import { fail, ok } from "@/lib/http";

export async function GET() {
  try {
    await sql`select 1`;
    return ok({ ok: true, db: "ok" });
  } catch {
    return fail("DB_DOWN", "Datenbank nicht erreichbar.", 503);
  }
}
