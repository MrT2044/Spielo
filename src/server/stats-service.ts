import "server-only";
import { and, desc, eq, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { gameRounds, users } from "@/lib/db/schema";

export type LeaderboardType = "balance" | "bigwin" | "multiplier";

export type LeaderRow = { userId: string; username: string; valueCents: number; multiplier?: number; game?: string; at?: string };

export async function leaderboard(type: LeaderboardType): Promise<LeaderRow[]> {
  if (type === "balance") {
    const rows = await db
      .select({ userId: users.id, username: users.username, valueCents: users.balanceCents })
      .from(users)
      .orderBy(desc(users.balanceCents), users.createdAt)
      .limit(50);
    return rows;
  }
  const order =
    type === "bigwin"
      ? sql`r.final_win_cents desc, r.created_at asc`
      : sql`(r.final_win_cents::numeric / r.stake_cents) desc, r.created_at asc`;
  const rows = await db.execute<{
    user_id: string;
    username: string;
    final_win_cents: string;
    stake_cents: string;
    game: string;
    created_at: string;
  }>(sql`
    select * from (
      select distinct on (r.user_id) r.user_id, u.username, r.final_win_cents, r.stake_cents, r.game, r.created_at
      from game_rounds r join users u on u.id = r.user_id
      where r.status = 'settled' and r.final_win_cents > 0 and r.stake_cents > 0
      order by r.user_id, ${order}
    ) t
    order by ${type === "bigwin" ? sql`final_win_cents desc` : sql`(final_win_cents::numeric / stake_cents) desc`}
    limit 50
  `);
  return rows.map((r) => ({
    userId: r.user_id,
    username: r.username,
    valueCents: Number(r.final_win_cents),
    multiplier: Math.round((Number(r.final_win_cents) / Number(r.stake_cents)) * 10) / 10,
    game: r.game,
    at: new Date(r.created_at).toISOString(),
  }));
}

export type GameStats = {
  game: string;
  rounds: number;
  betCents: number;
  winCents: number;
  netCents: number;
  rtp: number | null;
  biggestWinCents: number;
  freeSpinsTriggered: number;
  gambleWon: number;
  gambleLost: number;
  gambleNetCents: number;
  rescueRounds: number;
};

/** Gesamt- und Pro-Spiel-Statistik aus game_rounds (nur abgeschlossene Runden). */
export async function userStats(userId: string): Promise<{ total: GameStats; perGame: GameStats[] }> {
  const rows = await db.execute<{
    game: string;
    rounds: string;
    bet: string | null;
    win: string | null;
    biggest: string | null;
    fs: string;
    gwon: string;
    glost: string;
    gnet: string | null;
    rescue: string;
  }>(sql`
    select game,
      count(*) as rounds,
      sum(bet_cents) as bet,
      sum(final_win_cents) as win,
      max(final_win_cents) as biggest,
      count(*) filter (where jsonb_typeof(details->'freeSpins') = 'object') as fs,
      count(*) filter (where details->'gamble'->>'result' = 'won' or (details ? 'gamble' and details->'gamble'->>'result' = 'collected' and final_win_cents > base_win_cents)) as gwon,
      count(*) filter (where details->'gamble'->>'result' = 'lost') as glost,
      sum(final_win_cents - base_win_cents) filter (where details ? 'gamble') as gnet,
      count(*) filter (where is_rescue) as rescue
    from game_rounds
    where user_id = ${userId} and status = 'settled'
    group by game
    order by game
  `);
  const perGame: GameStats[] = rows.map((r) => {
    const bet = Number(r.bet ?? 0);
    const win = Number(r.win ?? 0);
    return {
      game: r.game,
      rounds: Number(r.rounds),
      betCents: bet,
      winCents: win,
      netCents: win - bet,
      rtp: bet > 0 ? win / bet : null,
      biggestWinCents: Number(r.biggest ?? 0),
      freeSpinsTriggered: Number(r.fs),
      gambleWon: Number(r.gwon),
      gambleLost: Number(r.glost),
      gambleNetCents: Number(r.gnet ?? 0),
      rescueRounds: Number(r.rescue),
    };
  });
  const total = perGame.reduce<GameStats>(
    (a, g) => ({
      game: "gesamt",
      rounds: a.rounds + g.rounds,
      betCents: a.betCents + g.betCents,
      winCents: a.winCents + g.winCents,
      netCents: a.netCents + g.netCents,
      rtp: null,
      biggestWinCents: Math.max(a.biggestWinCents, g.biggestWinCents),
      freeSpinsTriggered: a.freeSpinsTriggered + g.freeSpinsTriggered,
      gambleWon: a.gambleWon + g.gambleWon,
      gambleLost: a.gambleLost + g.gambleLost,
      gambleNetCents: a.gambleNetCents + g.gambleNetCents,
      rescueRounds: a.rescueRounds + g.rescueRounds,
    }),
    {
      game: "gesamt", rounds: 0, betCents: 0, winCents: 0, netCents: 0, rtp: null, biggestWinCents: 0,
      freeSpinsTriggered: 0, gambleWon: 0, gambleLost: 0, gambleNetCents: 0, rescueRounds: 0,
    },
  );
  total.rtp = total.betCents > 0 ? total.winCents / total.betCents : null;
  return { total, perGame };
}

export type HistoryItem = {
  id: number;
  game: string;
  betCents: number;
  stakeCents: number;
  baseWinCents: number;
  finalWinCents: number | null;
  status: string;
  isRescue: boolean;
  createdAt: string;
  gamble: { mode: string; result?: string } | null;
  grid?: string[][];
  freeSpins?: { count: number; totalCents: number; special: string } | null;
  roulette?: { number: number; bets: { type: string; numbers: number[]; amountCents: number }[] };
};

/** Spielverlauf, neueste zuerst, 20 pro Seite (Cursor = letzte id). */
export async function history(userId: string, cursor?: number) {
  const rows = await db
    .select()
    .from(gameRounds)
    .where(and(eq(gameRounds.userId, userId), cursor ? lt(gameRounds.id, cursor) : undefined))
    .orderBy(desc(gameRounds.id))
    .limit(21);
  const items: HistoryItem[] = rows.slice(0, 20).map((r) => {
    const d = (r.details ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    const item: HistoryItem = {
      id: r.id,
      game: r.game,
      betCents: r.betCents,
      stakeCents: r.stakeCents,
      baseWinCents: r.baseWinCents,
      finalWinCents: r.finalWinCents,
      status: r.status,
      isRescue: r.isRescue,
      createdAt: r.createdAt.toISOString(),
      gamble: d.gamble ? { mode: d.gamble.mode, result: d.gamble.result } : null,
    };
    if (r.game === "roulette") item.roulette = { number: d.number, bets: d.bets ?? [] };
    else {
      item.grid = d.base?.finalGrid ?? d.base?.grid;
      item.freeSpins = d.freeSpins
        ? { count: d.freeSpins.awarded, totalCents: d.freeSpins.totalCents, special: d.freeSpins.special }
        : null;
    }
    return item;
  });
  return { items, nextCursor: rows.length > 20 ? items[items.length - 1].id : null };
}
