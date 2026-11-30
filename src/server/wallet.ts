import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, type Tx } from "@/lib/db/client";
import { gameRounds, pendingWins, users, type PendingWin, type User } from "@/lib/db/schema";
import { ACTION_MIN_INTERVAL_MS, BIG_WIN_MULTIPLIER, MIN_BET_CENTS } from "@/lib/config";
import { AppError } from "@/lib/http";
import { recordEvent } from "./activity-service";

/** Führt fn in einer Transaktion mit Row-Lock auf dem User aus (SELECT … FOR UPDATE). */
export async function withUserLock<T>(userId: string, fn: (tx: Tx, user: User) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    const [user] = await tx.select().from(users).where(eq(users.id, userId)).for("update");
    if (!user) throw new AppError("UNAUTHORIZED", "Bitte melde dich an.", 401);
    return fn(tx, user);
  });
}

/** Spam-Schutz: Aktionen schneller als ACTION_MIN_INTERVAL_MS werden abgelehnt. Setzt last_action_at. */
export async function throttleAction(tx: Tx, user: User) {
  const now = Date.now();
  if (user.lastActionAt && now - user.lastActionAt.getTime() < ACTION_MIN_INTERVAL_MS) {
    throw new AppError("TOO_FAST", "Nicht so schnell!", 429);
  }
  await tx.update(users).set({ lastActionAt: new Date(now) }).where(eq(users.id, user.id));
}

export async function credit(tx: Tx, userId: string, cents: number): Promise<number> {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new Error("credit: ungültiger Betrag");
  const [row] = await tx
    .update(users)
    .set({ balanceCents: sql`${users.balanceCents} + ${cents}` })
    .where(eq(users.id, userId))
    .returning({ balanceCents: users.balanceCents });
  return row.balanceCents;
}

export async function debit(tx: Tx, userId: string, cents: number): Promise<number> {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new Error("debit: ungültiger Betrag");
  const [row] = await tx
    .update(users)
    .set({ balanceCents: sql`${users.balanceCents} - ${cents}` })
    .where(sql`${users.id} = ${userId} and ${users.balanceCents} >= ${cents}`)
    .returning({ balanceCents: users.balanceCents });
  if (!row) throw new AppError("INSUFFICIENT_FUNDS", "Nicht genug Guthaben.", 400);
  return row.balanceCents;
}

export async function getBalance(tx: Tx, userId: string) {
  const [row] = await tx.select({ b: users.balanceCents }).from(users).where(eq(users.id, userId));
  return row.b;
}

type RoundDetails = Record<string, unknown> & { gamble?: GambleLog };
export type GambleLog = {
  mode: "cards" | "ladder";
  paidOutCents: number; // bereits während des Risikos gutgeschrieben (Leiter-Rest)
  steps: Record<string, unknown>[];
  result?: "won" | "lost" | "collected";
};

/** Rundenabschluss: final_win setzen, Status settled, ggf. big_win-Event. */
export async function settleRound(
  tx: Tx,
  opts: {
    roundId: number;
    userId: string;
    game: string;
    stakeCents: number;
    finalWinCents: number;
    balanceAfterCents: number;
    details?: RoundDetails;
  },
) {
  await tx
    .update(gameRounds)
    .set({
      finalWinCents: opts.finalWinCents,
      status: "settled",
      balanceAfterCents: opts.balanceAfterCents,
      ...(opts.details ? { details: opts.details } : {}),
    })
    .where(eq(gameRounds.id, opts.roundId));
  if (opts.stakeCents > 0 && opts.finalWinCents >= BIG_WIN_MULTIPLIER * opts.stakeCents) {
    await recordEvent(
      opts.userId,
      "big_win",
      {
        game: opts.game,
        amountCents: opts.finalWinCents,
        multiplier: Math.round((opts.finalWinCents / opts.stakeCents) * 10) / 10,
      },
      tx,
    );
  }
}

export async function getPending(tx: Tx, userId: string, lock = false) {
  const q = tx.select().from(pendingWins).where(eq(pendingWins.userId, userId));
  const [p] = lock ? await q.for("update") : await q;
  return p ?? null;
}

export async function getRound(tx: Tx, roundId: number) {
  const [r] = await tx.select().from(gameRounds).where(eq(gameRounds.id, roundId));
  return r;
}

/**
 * Offenen Gewinn abschließen. `amountCents` = Betrag, der jetzt gutgeschrieben wird (0 bei verlorenem Risiko).
 * Muss innerhalb von withUserLock laufen.
 */
export async function finishPending(
  tx: Tx,
  pending: PendingWin,
  amountCents: number,
  result: "won" | "lost" | "collected",
) {
  const round = await getRound(tx, pending.roundId);
  const details = (round.details ?? {}) as RoundDetails;
  const paidBefore = details.gamble?.paidOutCents ?? 0;
  const balance = amountCents > 0 ? await credit(tx, pending.userId, amountCents) : await getBalance(tx, pending.userId);
  if (details.gamble) details.gamble.result = result;
  await settleRound(tx, {
    roundId: round.id,
    userId: pending.userId,
    game: round.game,
    stakeCents: Number(round.stakeCents),
    finalWinCents: paidBefore + amountCents,
    balanceAfterCents: balance,
    details,
  });
  await tx.delete(pendingWins).where(eq(pendingWins.userId, pending.userId));
  return balance;
}

/** Offenen Gewinn (falls vorhanden) automatisch annehmen. Gibt neuen Kontostand oder null zurück. */
export async function collectPending(tx: Tx, userId: string): Promise<number | null> {
  const pending = await getPending(tx, userId, true);
  if (!pending) return null;
  return finishPending(tx, pending, pending.amountCents, "collected");
}

export function pendingToClient(p: PendingWin | null) {
  if (!p) return null;
  return {
    roundId: p.roundId,
    game: p.game,
    amountCents: p.amountCents,
    mode: p.mode as "cards" | "ladder" | null,
    ladderIndex: p.ladderIndex,
    cardDoubles: p.cardDoubles,
    cardHistory: p.cardHistory as { color: "red" | "black"; rank: string; suit: string }[],
  };
}

export function rescueToClient(user: User, hasPending: boolean) {
  const now = Date.now();
  const cooldownActive = !!user.rescueCooldownUntil && user.rescueCooldownUntil.getTime() > now;
  const broke = user.balanceCents < MIN_BET_CENTS && !hasPending;
  return {
    spinsLeft: user.rescueSpinsLeft,
    game: user.rescueSpinsLeft > 0 ? user.rescueGame : null,
    cooldownUntil: cooldownActive ? user.rescueCooldownUntil!.toISOString() : null,
    broke,
    canClaim: broke && user.rescueSpinsLeft === 0 && !cooldownActive,
  };
}

/** Daten für Header/Client-State. */
export async function getMe(userId: string) {
  return db.transaction(async (tx) => {
    const [user] = await tx.select().from(users).where(eq(users.id, userId));
    const pending = await getPending(tx, userId);
    return {
      username: user.username,
      role: user.role as "player" | "admin",
      balanceCents: user.balanceCents,
      pending: pendingToClient(pending),
      rescue: rescueToClient(user, !!pending),
    };
  });
}

/** Lobby-Laden sammelt offene Gewinne ein. */
export async function collectPendingStandalone(userId: string) {
  await withUserLock(userId, (tx) => collectPending(tx, userId));
}
