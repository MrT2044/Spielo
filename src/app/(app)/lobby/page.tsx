import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { collectPendingStandalone, getMe } from "@/server/wallet";
import { MACHINES } from "@/games/slots/machines";
import { THEMES } from "@/components/cabinet/Cabinet";
import { MachineTile } from "@/components/lobby/MachineTile";
import { SyncMe } from "@/components/SyncMe";
import { RouletteTile } from "@/components/lobby/RouletteTile";
import { RescueBanner } from "@/components/lobby/RescueBanner";

export const metadata: Metadata = { title: "Lobby" };

const TILE: Record<string, { symbols: string[]; badges: string[] }> = {
  classic: { symbols: ["seven", "melon", "cherry"], badges: ["Klassisch", "Scatter"] },
  book: { symbols: ["codex", "explorer", "jaguar"], badges: ["Freispiele", "Expanding"] },
  multiwild: { symbols: ["wild", "seven", "bell"], badges: ["Multi-Wilds", "×2 ×3 ×5"] },
};

export default async function LobbyPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  // Offene Gewinne beim Laden der Lobby automatisch einsammeln → nie verlorene Gewinne.
  await collectPendingStandalone(user.id);
  const me = await getMe(user.id);

  return (
    <div className="space-y-5">
      <SyncMe me={me} />
      <h1 className="sr-only">Lobby</h1>
      <RescueBanner machines={Object.values(MACHINES).map((m) => ({ slug: m.slug, name: m.displayName }))} />
      <section>
        <h2 className="mb-2 text-sm font-bold tracking-widest text-zinc-400">SPIELAUTOMATEN</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Object.values(MACHINES).map((m) => (
              <MachineTile
                key={m.slug}
                href={`/slots/${m.slug}`}
                title={m.displayName}
                theme={THEMES[m.slug]}
                symbols={TILE[m.slug]?.symbols ?? m.symbols}
                lines={m.lines}
                badges={TILE[m.slug]?.badges ?? []}
              />
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-2 text-sm font-bold tracking-widest text-zinc-400">TISCHSPIELE</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <RouletteTile />
        </div>
      </section>
    </div>
  );
}
