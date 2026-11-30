import { handle, ok, AppError } from "@/lib/http";
import { requireUser } from "@/lib/auth/current-user";
import { leaderboard, type LeaderboardType } from "@/server/stats-service";

const TYPES: LeaderboardType[] = ["balance", "bigwin", "multiplier"];

export const GET = handle(async (req: Request) => {
  await requireUser();
  const type = (new URL(req.url).searchParams.get("type") ?? "balance") as LeaderboardType;
  if (!TYPES.includes(type)) throw new AppError("INVALID_INPUT", "Unbekannte Rangliste.", 400);
  return ok({ type, rows: await leaderboard(type) });
});
