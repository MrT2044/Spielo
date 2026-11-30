import { formatCredits } from "@/lib/money";
import { gameName } from "@/lib/game-names";
import type { GameStats } from "@/server/stats-service";

function pct(x: number | null) {
  return x === null ? "–" : `${(x * 100).toFixed(1).replace(".", ",")} %`;
}

function Kpi({ label, value, tone }: { label: string; value: string; tone?: "pos" | "neg" }) {
  return (
    <div className="rounded-xl bg-zinc-900 p-3">
      <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{label}</div>
      <div className={`mt-0.5 font-mono text-lg font-bold ${tone === "pos" ? "text-emerald-400" : tone === "neg" ? "text-rose-400" : "text-zinc-100"}`}>
        {value}
      </div>
    </div>
  );
}

export function StatsView({ total, perGame }: { total: GameStats; perGame: GameStats[] }) {
  const net = total.netCents;
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold tracking-widest text-zinc-400">STATISTIK</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Kpi label="Runden" value={String(total.rounds)} />
        <Kpi label="Gesamteinsatz" value={formatCredits(total.betCents)} />
        <Kpi label="Gesamtgewinn" value={formatCredits(total.winCents)} />
        <Kpi label="Netto" value={`${net > 0 ? "+" : ""}${formatCredits(net)}`} tone={net > 0 ? "pos" : net < 0 ? "neg" : undefined} />
        <Kpi label="Persönlicher RTP" value={pct(total.rtp)} />
        <Kpi label="Größter Gewinn" value={formatCredits(total.biggestWinCents)} />
        <Kpi label="Freispiele ausgelöst" value={String(total.freeSpinsTriggered)} />
        <Kpi
          label="Risiko-Bilanz"
          value={`${total.gambleWon} / ${total.gambleLost} (${total.gambleNetCents >= 0 ? "+" : ""}${formatCredits(total.gambleNetCents)})`}
          tone={total.gambleNetCents > 0 ? "pos" : total.gambleNetCents < 0 ? "neg" : undefined}
        />
      </div>
      {perGame.length > 0 && (
        <div className="overflow-x-auto rounded-xl bg-zinc-900">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-[11px] uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="p-2">Spiel</th>
                <th className="p-2 text-right">Runden</th>
                <th className="p-2 text-right">Einsatz</th>
                <th className="p-2 text-right">Gewinn</th>
                <th className="p-2 text-right">Netto</th>
                <th className="p-2 text-right">RTP</th>
                <th className="p-2 text-right">Max.</th>
                <th className="p-2 text-right">FS</th>
                <th className="p-2 text-right">Risiko +/−</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {perGame.map((g) => (
                <tr key={g.game} className="border-t border-white/5">
                  <td className="p-2 font-sans font-semibold">{gameName(g.game)}</td>
                  <td className="p-2 text-right">{g.rounds}</td>
                  <td className="p-2 text-right">{formatCredits(g.betCents)}</td>
                  <td className="p-2 text-right">{formatCredits(g.winCents)}</td>
                  <td className={`p-2 text-right ${g.netCents > 0 ? "text-emerald-400" : g.netCents < 0 ? "text-rose-400" : ""}`}>
                    {formatCredits(g.netCents)}
                  </td>
                  <td className="p-2 text-right">{pct(g.rtp)}</td>
                  <td className="p-2 text-right">{formatCredits(g.biggestWinCents)}</td>
                  <td className="p-2 text-right">{g.game === "book" ? g.freeSpinsTriggered : "–"}</td>
                  <td className="p-2 text-right">
                    {g.game === "roulette" ? "–" : `${g.gambleWon}/${g.gambleLost}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="p-2 text-[11px] text-zinc-500">
            Einsatz = tatsächlich abgebucht (Rettungs-Freispiele zählen als 0). RTP = Gewinn ÷ Einsatz.
          </p>
        </div>
      )}
    </section>
  );
}
