import "server-only";
import { randomInt } from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { db, type Tx } from "@/lib/db/client";
import { inviteCodes } from "@/lib/db/schema";
import { AppError } from "@/lib/http";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeInvite(code: string) {
  return code.trim().toUpperCase();
}

export function randomInviteCode(len = 8) {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

/** Prüft den Code (mit Row-Lock) und erhöht `uses` – innerhalb der Registrierungs-Transaktion. */
export async function consumeInvite(tx: Tx, rawCode: string) {
  const code = normalizeInvite(rawCode);
  const [inv] = await tx.select().from(inviteCodes).where(eq(inviteCodes.code, code)).for("update");
  const invalid = new AppError("INVALID_INVITE", "Einladungscode ungültig oder aufgebraucht.", 400);
  if (!inv || !inv.active) throw invalid;
  if (inv.expiresAt && inv.expiresAt.getTime() <= Date.now()) throw invalid;
  if (inv.maxUses !== null && inv.uses >= inv.maxUses) throw invalid;
  await tx
    .update(inviteCodes)
    .set({ uses: sql`${inviteCodes.uses} + 1` })
    .where(eq(inviteCodes.id, inv.id));
  return inv.id;
}

export async function createInvite(opts: {
  code?: string;
  maxUses?: number | null;
  expiresAt?: Date | null;
  createdBy?: string | null;
}) {
  const code = opts.code ? normalizeInvite(opts.code) : randomInviteCode();
  if (!/^[A-Z0-9_-]{4,32}$/.test(code)) {
    throw new AppError("INVALID_INPUT", "Code: 4–32 Zeichen (A–Z, 0–9, _ oder -).", 400);
  }
  const [row] = await db
    .insert(inviteCodes)
    .values({
      code,
      maxUses: opts.maxUses ?? null,
      expiresAt: opts.expiresAt ?? null,
      createdBy: opts.createdBy ?? null,
    })
    .onConflictDoNothing()
    .returning();
  if (!row) throw new AppError("CODE_EXISTS", "Diesen Code gibt es schon.", 409);
  return row;
}

export function listInvites() {
  return db.select().from(inviteCodes).orderBy(desc(inviteCodes.createdAt));
}

export async function setInviteActive(id: string, active: boolean) {
  await db.update(inviteCodes).set({ active }).where(eq(inviteCodes.id, id));
}
