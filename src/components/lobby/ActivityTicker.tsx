import { formatCredits } from "@/lib/money";
import { gameName } from "@/lib/game-names";

export type TickerEvent = { id: number; type: string; username: string; payload: Record<string, unknown> };

function text(e: TickerEvent) {
  const p = e.payload as { amountCents?: number; game?: string; multiplier?: number };
  switch (e.type) {
    case "big_win":
      return `🔥 ${e.username} gewinnt ${formatCredits(p.amountCents ?? 0)} Credits in ${gameName(p.game ?? "")}${p.multiplier ? ` (${p.multiplier}×)` : ""}`;
    case "jackpot_ladder":
      return `🪜 ${e.username} erreicht die Leiterspitze: ${formatCredits(p.amountCents ?? 0)} Credits`;
    case "registered":
      return `👋 ${e.username} ist neu dabei`;
    default:
      return null;
  }
}

/** Social-Ticker: letzte 10 Ereignisse. */
export function ActivityTicker({ events }: { events: TickerEvent[] }) {
  const lines = events.map((e) => ({ id: e.id, t: text(e) })).filter((l) => l.t);
  if (lines.length === 0) return null;
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black/60 py-2" aria-label="Neuigkeiten">
      <div className="flex w-max animate-[ticker_40s_linear_infinite] gap-10 whitespace-nowrap px-4 text-sm text-zinc-200 motion-reduce:animate-none">
        {[...lines, ...lines].map((l, i) => (
          <span key={i} aria-hidden={i >= lines.length}>
            {l.t}
          </span>
        ))}
      </div>
    </div>
  );
}
