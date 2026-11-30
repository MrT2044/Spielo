import "server-only";
import { eq } from "drizzle-orm";
import { cryptoRng } from "@/lib/crypto-rng";
import { CARD_GAMBLE_MAX_AMOUNT_CENTS, CARD_GAMBLE_MAX_DOUBLES, LADDER_STEPS_CENTS } from "@/lib/config";
import { AppError } from "@/lib/http";
import { gameRounds, pendingWins, type PendingWin } from "@/lib/db/schema";
import type { Tx } from "@/lib/db/client";
import { canCardGamble, cardStep, type Card, type CardColor } from "@/games/gamble/cards";
import { ladderEntry, ladderStep } from "@/games/gamble/ladder";
import { recordEvent } from "./activity-service";
import {
  credit,
  finishPending,
  getBalance,
  getPending,
  getRound,
  pendingToClient,
  rescueToClient,
  throttleAction,
  withUserLock,
  type GambleLog,
} from "./wallet";
import type { User } from "@/lib/db/schema";

const NO_PENDING = new AppError("NO_PENDING", "Kein offener Gewinn.", 400);

async function logGamble(tx: Tx, roundId: number, mode: "cards" | "ladder", fn: (g: GambleLog) => void) {
  const round = await getRound(tx, roundId);
  const details = { ...(round.details as Record<string, unknown>) } as Record<string, unknown> & { gamble?: GambleLog };
  details.gamble ??= { mode, paidOutCents: 0, steps: [] };
  fn(details.gamble);
  await tx.update(gameRounds).set({ details }).where(eq(gameRounds.id, roundId));
}

async function state(tx: Tx, user: User) {
  const p = await getPending(tx, user.id);
  const balanceCents = await getBalance(tx, user.id);
  return {
    balanceCents,
    pending: pendingToClient(p),
    rescue: rescueToClient({ ...user, balanceCents }, !!p),
  };
}

async function requirePending(tx: Tx, userId: string): Promise<PendingWin> {
  const p = await getPending(tx, userId, true);
  if (!p) throw NO_PENDING;
  return p;
}

export async function collect(userId: string) {
  return withUserLock(userId, async (tx, user) => {
    const p = await requirePending(tx, userId);
    await finishPending(tx, p, p.amountCents, "collected");
    return state(tx, user);
  });
}

export async function gambleCards(userId: string, color: CardColor) {
  return withUserLock(userId, async (tx, user) => {
    await throttleAction(tx, user);
    const p = await requirePending(tx, userId);
    if (p.mode === "ladder") throw new AppError("WRONG_MODE", "Du spielst bereits die Risikoleiter.", 400);
    if (!canCardGamble(p.amountCents, p.cardDoubles, CARD_GAMBLE_MAX_DOUBLES, CARD_GAMBLE_MAX_AMOUNT_CENTS)) {
      throw new AppError("GAMBLE_LIMIT", "Limit erreicht – bitte annehmen.", 400);
    }
    const step = cardStep(p.amountCents, color, cryptoRng);
    const history = [step.card, ...((p.cardHistory as Card[]) ?? [])].slice(0, 5);
    const doubles = p.cardDoubles + (step.won ? 1 : 0);
    await logGamble(tx, p.roundId, "cards", (g) =>
      g.steps.push({ guess: color, card: step.card, won: step.won, amountCents: step.amountCents }),
    );

    let canContinue = false;
    if (!step.won) {
      await finishPending(tx, p, 0, "lost");
    } else {
      canContinue = canCardGamble(step.amountCents, doubles, CARD_GAMBLE_MAX_DOUBLES, CARD_GAMBLE_MAX_AMOUNT_CENTS);
      if (canContinue) {
        await tx
          .update(pendingWins)
          .set({ mode: "cards", amountCents: step.amountCents, cardDoubles: doubles, cardHistory: history, updatedAt: new Date() })
          .where(eq(pendingWins.userId, userId));
      } else {
        // Limit erreicht → automatisch annehmen
        await finishPending(tx, { ...p, amountCents: step.amountCents }, step.amountCents, "won");
      }
    }
    return {
      won: step.won,
      card: step.card,
      amountCents: step.amountCents,
      history,
      canContinue,
      autoCollected: step.won && !canContinue,
      ...(await state(tx, user)),
    };
  });
}

export async function ladderStart(userId: string) {
  return withUserLock(userId, async (tx, user) => {
    await throttleAction(tx, user);
    const p = await requirePending(tx, userId);
    if (p.mode === "cards") throw new AppError("WRONG_MODE", "Du spielst bereits das Karten-Risiko.", 400);
    if (p.mode === "ladder") {
      return { ladderIndex: p.ladderIndex!, amountCents: p.amountCents, paidOutRemainderCents: 0, ...(await state(tx, user)) };
    }
    const entry = ladderEntry(p.amountCents, LADDER_STEPS_CENTS);
    if (!entry) throw new AppError("LADDER_UNAVAILABLE", "Für diesen Betrag ist die Leiter nicht verfügbar.", 400);
    if (entry.remainderCents > 0) await credit(tx, userId, entry.remainderCents);
    await logGamble(tx, p.roundId, "ladder", (g) => {
      g.paidOutCents += entry.remainderCents;
      g.steps.push({ entry: entry.index, stepCents: entry.stepCents, remainderCents: entry.remainderCents });
    });
    await tx
      .update(pendingWins)
      .set({ mode: "ladder", ladderIndex: entry.index, amountCents: entry.stepCents, updatedAt: new Date() })
      .where(eq(pendingWins.userId, userId));
    return {
      ladderIndex: entry.index,
      amountCents: entry.stepCents,
      paidOutRemainderCents: entry.remainderCents,
      ...(await state(tx, user)),
    };
  });
}

export async function ladderClimb(userId: string) {
  return withUserLock(userId, async (tx, user) => {
    await throttleAction(tx, user);
    const p = await requirePending(tx, userId);
    if (p.mode !== "ladder" || p.ladderIndex === null) {
      throw new AppError("WRONG_MODE", "Starte zuerst die Risikoleiter.", 400);
    }
    const step = ladderStep(p.ladderIndex, LADDER_STEPS_CENTS, cryptoRng);
    await logGamble(tx, p.roundId, "ladder", (g) =>
      g.steps.push({ from: p.ladderIndex, won: step.won, to: step.index, amountCents: step.amountCents }),
    );
    let autoCollected = false;
    if (!step.won) {
      await finishPending(tx, p, 0, "lost");
    } else if (step.top) {
      autoCollected = true;
      await finishPending(tx, { ...p, amountCents: step.amountCents }, step.amountCents, "won");
      await recordEvent(userId, "jackpot_ladder", { game: p.game, amountCents: step.amountCents }, tx);
    } else {
      await tx
        .update(pendingWins)
        .set({ ladderIndex: step.index, amountCents: step.amountCents, updatedAt: new Date() })
        .where(eq(pendingWins.userId, userId));
    }
    return {
      won: step.won,
      ladderIndex: step.index,
      amountCents: step.amountCents,
      autoCollected,
      ...(await state(tx, user)),
    };
  });
}
