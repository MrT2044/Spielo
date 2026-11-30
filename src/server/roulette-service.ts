import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { gameRounds } from "@/lib/db/schema";
import { cryptoRng } from "@/lib/crypto-rng";
import { AppError } from "@/lib/http";
import { ROULETTE_MAX_PLEIN_CENTS, ROULETTE_MAX_TOTAL_BET_CENTS } from "@/lib/config";
import { colorOf, spinWheel } from "@/games/roulette/wheel";
import { BetError, evaluateBets, validateBets } from "@/games/roulette/evaluate";
import { collectPending, credit, debit, getBalance, rescueToClient, settleRound, throttleAction, withUserLock } from "./wallet";

export async function spinRoulette(userId: string, rawBets: { type: string; numbers: number[]; amountCents: number }[]) {
  let bets;
  try {
    bets = validateBets(rawBets, {
      maxTotalCents: ROULETTE_MAX_TOTAL_BET_CENTS,
      maxStraightCents: ROULETTE_MAX_PLEIN_CENTS,
      minChipCents: 20,
    });
  } catch (e) {
    if (e instanceof BetError) throw new AppError("INVALID_BET", e.message, 400);
    throw e;
  }
  const total = bets.reduce((a, b) => a + b.amountCents, 0);

  return withUserLock(userId, async (tx, user) => {
    await throttleAction(tx, user);
    await collectPending(tx, userId);
    if (user.rescueSpinsLeft > 0) {
      throw new AppError("RESCUE_ACTIVE", "Spiele zuerst deine Rettungs-Freispiele.", 400);
    }
    await debit(tx, userId, total);
    const number = spinWheel(cryptoRng);
    const { wins, totalWinCents } = evaluateBets(bets, number);
    const balanceCents = totalWinCents > 0 ? await credit(tx, userId, totalWinCents) : await getBalance(tx, userId);
    const details = { number, color: colorOf(number), bets, wins };
    const [round] = await tx
      .insert(gameRounds)
      .values({
        userId,
        game: "roulette",
        betCents: total,
        stakeCents: total,
        baseWinCents: totalWinCents,
        status: "open",
        details,
      })
      .returning({ id: gameRounds.id });
    await settleRound(tx, {
      roundId: round.id,
      userId,
      game: "roulette",
      stakeCents: total,
      finalWinCents: totalWinCents,
      balanceAfterCents: balanceCents,
    });
    return {
      roundId: round.id,
      number,
      color: colorOf(number),
      wins,
      totalBetCents: total,
      totalWinCents,
      balanceCents,
      pending: null,
      rescue: rescueToClient({ ...user, balanceCents }, false),
    };
  });
}

/** Letzte gezogene Zahlen des Spielers (neueste zuerst). */
export async function recentNumbers(userId: string, limit = 12) {
  const rows = await db
    .select({ details: gameRounds.details })
    .from(gameRounds)
    .where(and(eq(gameRounds.userId, userId), eq(gameRounds.game, "roulette")))
    .orderBy(desc(gameRounds.id))
    .limit(limit);
  return rows.map((r) => (r.details as { number: number }).number);
}
