/**
 * Ersten Einladungscode erzeugen (bevor es einen Admin gibt).
 *   npm run invite:create -- --uses 5 [--code MEINCODE] [--days 7]
 * Nutzt DATABASE_URL (bzw. DATABASE_URL_DIRECT) aus .env.local.
 */
import { randomInt } from "node:crypto";
import postgres from "postgres";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code =
  arg("code")?.toUpperCase() ??
  Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const uses = arg("uses") ? Number(arg("uses")) : null;
const days = arg("days") ? Number(arg("days")) : null;
const expiresAt = days ? new Date(Date.now() + days * 86_400_000) : null;

const url = process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL fehlt (.env.local)");
const sql = postgres(url, { prepare: false, max: 1 });

async function main() {
  await sql`insert into invite_codes (code, max_uses, expires_at) values (${code}, ${uses}, ${expiresAt})`;
  console.log(`Einladungscode: ${code}  (Nutzungen: ${uses ?? "unbegrenzt"}${expiresAt ? `, gültig bis ${expiresAt.toLocaleString("de-DE")}` : ""})`);
  await sql.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
