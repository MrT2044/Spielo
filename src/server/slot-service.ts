import "server-only";
import { eq } from "drizzle-orm";
import { cryptoRng } from "@/lib/crypto-rng";
import { BET_LEVELS_CENTS, RESCUE_BET_CENTS, RESCUE_COOLDOWN_MIN } from "@/lib/config";
import { AppError } from "@/lib/http";
import { gameRounds, pendingWins, users } from "@/lib/db/schema";
import { getMachine } from "@/games/slots/machines";
import { spinMachine } from "@/games/slots/spin";
import type { SpinOutcome } from "@/games/slots/types";
import {
  collectPending,
  debit,
  getBalance,
  pendingToClient,
  rescueToClient,
  throttleAction,
  withUserLock,
} from "./wallet";

/** Stopps braucht der Client nicht. */
function strip(o: SpinOutcome) {
  const { stops, ...rest } = o;
  void stops;
  return rest;
}

export async function spinSlot(userId: string, slug: string, req: { betCents?: number; rescue?: boolean }) {
  const machine = getMachine(slug);
  if (!machine) throw new AppError("NOT_FOUND", "Diesen Automaten gibt es nicht.", 404);

  return withUserLock(userId, async (tx, user) => {
    await throttleAction(tx, user);
    const collected = await collectPending(tx, userId);

    let stake: number;
    let bet: number;
    let rescueLeft = user.rescueSpinsLeft;
    let cooldownUntil = user.rescueCooldownUntil;

    if (req.rescue) {
      if (user.rescueSpinsLeft <= 0 || user.rescueGame !== slug) {
        throw new AppError("NO_RESCUE", "Keine Rettungs-Freispiele für diesen Automaten.", 400);
      }
      stake = RESCUE_BET_CENTS;
      bet = 0;
      rescueLeft -= 1;
      if (rescueLeft === 0) cooldownUntil = new Date(Date.now() + RESCUE_COOLDOWN_MIN * 60_000);
      await tx
        .update(users)
        .set({ rescueSpinsLeft: rescueLeft, rescueCooldownUntil: cooldownUntil })
        .where(eq(users.id, userId));
    } else {
      if (!req.betCents || !(BET_LEVELS_CENTS as readonly number[]).includes(req.betCents)) {
        throw new AppError("INVALID_BET", "Ungültiger Einsatz.", 400);
      }
      if (user.rescueSpinsLeft > 0) {
        throw new AppError("RESCUE_ACTIVE", "Spiele zuerst deine Rettungs-Freispiele.", 400);
      }
      stake = bet = req.betCents;
      await debit(tx, userId, bet);
    }

    const result = spinMachine(machine, stake, cryptoRng);
    const win = result.totalWinCents;
    const details = {
      base: strip(result.base),
      freeSpins: result.freeSpins
        ? { ...result.freeSpins, spins: result.freeSpins.spins.map(strip) }
        : null,
      lineBetCents: result.lineBetCents,
    };
    const balanceAfterSpin = await getBalance(tx, userId);

    const [round] = await tx
      .insert(gameRounds)
      .values({
        userId,
        game: slug,
        betCents: bet,
        stakeCents: stake,
        baseWinCents: win,
        finalWinCents: win > 0 ? null : 0,
        isRescue: !!req.rescue,
        status: win > 0 ? "open" : "settled",
        details,
        balanceAfterCents: win > 0 ? null : balanceAfterSpin,
      })
      .returning({ id: gameRounds.id });

    let pending = null;
    if (win > 0) {
      [pending] = await tx
        .insert(pendingWins)
        .values({ userId, roundId: round.id, game: slug, amountCents: win })
        .returning();
    }

    const updatedUser = { ...user, balanceCents: balanceAfterSpin, rescueSpinsLeft: rescueLeft, rescueCooldownUntil: cooldownUntil };
    return {
      roundId: round.id,
      ...details,
      totalWinCents: win,
      stakeCents: stake,
      collected: collected !== null,
      balanceCents: balanceAfterSpin,
      pending: pendingToClient(pending),
      rescue: rescueToClient(updatedUser, !!pending),
    };
  });
}
