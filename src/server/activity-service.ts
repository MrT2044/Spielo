import "server-only";
import { desc, eq } from "drizzle-orm";
import { db, type Tx } from "@/lib/db/client";
import { activityEvents, users } from "@/lib/db/schema";

/** Social-Schnittstelle: Ereignisse für Ticker/Feed. Später erweiterbar (Freunde, Realtime). */
export type ActivityType = "registered" | "big_win" | "jackpot_ladder";

export async function recordEvent(
  userId: string,
  type: ActivityType,
  payload: Record<string, unknown> = {},
  tx?: Tx,
) {
  await (tx ?? db).insert(activityEvents).values({ userId, type, payload });
}

export async function recentEvents(limit = 10) {
  return db
    .select({
      id: activityEvents.id,
      type: activityEvents.type,
      payload: activityEvents.payload,
      createdAt: activityEvents.createdAt,
      username: users.username,
    })
    .from(activityEvents)
    .innerJoin(users, eq(users.id, activityEvents.userId))
    .orderBy(desc(activityEvents.createdAt))
    .limit(limit);
}
