import "server-only";
import { and, count, eq, gt, lt } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { authAttempts } from "@/lib/db/schema";
import { AppError } from "@/lib/http";

export async function countAttempts(key: string, windowMin: number, failuresOnly = true) {
  const since = new Date(Date.now() - windowMin * 60_000);
  const conds = [eq(authAttempts.key, key), gt(authAttempts.createdAt, since)];
  if (failuresOnly) conds.push(eq(authAttempts.success, false));
  const [row] = await db.select({ n: count() }).from(authAttempts).where(and(...conds));
  return row?.n ?? 0;
}

export async function recordAttempt(key: string, success: boolean) {
  await db.insert(authAttempts).values({ key, success });
  // Gelegentlich aufräumen (älter als 1 Tag).
  if (Math.random() < 0.05) {
    await db.delete(authAttempts).where(lt(authAttempts.createdAt, new Date(Date.now() - 86_400_000)));
  }
}

export async function assertNotLimited(
  rules: { key: string; max: number; windowMin: number; failuresOnly?: boolean }[],
) {
  for (const r of rules) {
    const n = await countAttempts(r.key, r.windowMin, r.failuresOnly ?? true);
    if (n >= r.max) {
      throw new AppError(
        "RATE_LIMITED",
        `Zu viele Versuche. Bitte warte ${r.windowMin >= 60 ? "eine Stunde" : `${r.windowMin} Minuten`} und versuche es erneut.`,
        429,
      );
    }
  }
}
