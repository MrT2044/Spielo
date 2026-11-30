import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { leaderboard } from "@/server/stats-service";
import { LeaderboardView } from "./LeaderboardView";

export const metadata: Metadata = { title: "Rangliste" };

export default async function LeaderboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [balance, bigwin, multiplier] = await Promise.all([
    leaderboard("balance"),
    leaderboard("bigwin"),
    leaderboard("multiplier"),
  ]);
  return <LeaderboardView me={user.id} data={{ balance, bigwin, multiplier }} />;
}
