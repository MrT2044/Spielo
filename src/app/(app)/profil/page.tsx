import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { history, userStats } from "@/server/stats-service";
import { formatDateTime } from "@/lib/game-names";
import { StatsView } from "./StatsView";
import { HistoryList } from "./HistoryList";
import { AccountSection } from "./AccountSection";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [stats, hist] = await Promise.all([userStats(user.id), history(user.id)]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-wide text-amber-300">{user.username}</h1>
        <p className="text-xs text-zinc-500">Dabei seit {formatDateTime(user.createdAt.toISOString())}</p>
      </div>
      <StatsView total={stats.total} perGame={stats.perGame} />
      <HistoryList initial={hist.items} initialCursor={hist.nextCursor} />
      <AccountSection />
    </div>
  );
}
