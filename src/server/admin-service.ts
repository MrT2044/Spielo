import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { AppError } from "@/lib/http";
import { withUserLock } from "./wallet";

export async function listUsers() {
  return db
    .select({
      id: users.id,
      username: users.username,
      role: users.role,
      balanceCents: users.balanceCents,
      createdAt: users.createdAt,
      lastActionAt: users.lastActionAt,
      lastLoginAt: users.lastLoginAt,
    })
    .from(users)
    .orderBy(asc(users.createdAt));
}

/** Guthaben setzen (für Tests/Neustarts) – mit Row-Lock. */
export async function setBalance(userId: string, balanceCents: number) {
  if (!Number.isSafeInteger(balanceCents) || balanceCents < 0 || balanceCents > 100_000_000) {
    throw new AppError("INVALID_INPUT", "Ungültiger Betrag.", 400);
  }
  return withUserLock(userId, async (tx) => {
    await tx.update(users).set({ balanceCents }).where(eq(users.id, userId));
    return { ok: true };
  });
}
