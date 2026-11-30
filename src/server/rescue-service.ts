import "server-only";
import { eq } from "drizzle-orm";
import { users } from "@/lib/db/schema";
import { MIN_BET_CENTS, RESCUE_SPINS } from "@/lib/config";
import { AppError } from "@/lib/http";
import { getMachine } from "@/games/slots/machines";
import { getPending, rescueToClient, withUserLock } from "./wallet";

/** 10 Rettungs-Freispiele beanspruchen – nur wenn pleite, keine offenen Freispiele und keine Sperre. */
export async function claimRescue(userId: string, slug: string) {
  if (!getMachine(slug)) throw new AppError("NOT_FOUND", "Diesen Automaten gibt es nicht.", 404);
  return withUserLock(userId, async (tx, user) => {
    const pending = await getPending(tx, userId);
    if (pending || user.balanceCents >= MIN_BET_CENTS) {
      throw new AppError("NOT_BROKE", "Rettungs-Freispiele gibt es nur, wenn du pleite bist.", 400);
    }
    if (user.rescueSpinsLeft > 0) throw new AppError("RESCUE_ACTIVE", "Du hast noch Rettungs-Freispiele.", 400);
    if (user.rescueCooldownUntil && user.rescueCooldownUntil.getTime() > Date.now()) {
      throw new AppError("RESCUE_COOLDOWN", "Die Pause läuft noch.", 400);
    }
    await tx
      .update(users)
      .set({ rescueSpinsLeft: RESCUE_SPINS, rescueGame: slug, rescueCooldownUntil: null })
      .where(eq(users.id, userId));
    const updated = { ...user, rescueSpinsLeft: RESCUE_SPINS, rescueGame: slug, rescueCooldownUntil: null };
    return { rescue: rescueToClient(updated, false), balanceCents: user.balanceCents };
  });
}
