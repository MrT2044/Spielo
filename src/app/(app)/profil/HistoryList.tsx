"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { formatCredits } from "@/lib/money";
import { formatDateTime, gameName } from "@/lib/game-names";
import { SymbolIcon, SYMBOL_NAMES } from "@/components/symbols";
import { BET_LABEL, type BetType } from "@/games/roulette/bets";
import { colorOf } from "@/games/roulette/wheel";
import type { HistoryItem } from "@/server/stats-service";

const GAMBLE_RESULT: Record<string, string> = { won: "gewonnen", lost: "verloren", collected: "angenommen" };

export function HistoryList({ initial, initialCursor }: { initial: HistoryItem[]; initialCursor: number | null }) {
  const [items, setItems] = useState(initial);
  const [cursor, setCursor] = useState(initialCursor);
  const [open, setOpen] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  async function more() {
    if (!cursor) return;
    setLoading(true);
    try {
      const r = await api<{ items: HistoryItem[]; nextCursor: number | null }>(`/api/history?cursor=${cursor}`);
      setItems((i) => [...i, ...r.items]);
      setCursor(r.nextCursor);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-bold tracking-widest text-zinc-400">SPIELVERLAUF</h2>
      {items.length === 0 && <p className="rounded-xl bg-zinc-900 p-6 text-center text-sm text-zinc-400">Noch keine Runden gespielt.</p>}
      <ul className="space-y-1.5">
        {items.map((it) => {
          const win = it.finalWinCents ?? it.baseWinCents;
          const isOpen = open === it.id;
          return (
            <li key={it.id} className="overflow-hidden rounded-xl bg-zinc-900">
              <button
                onClick={() => setOpen(isOpen ? null : it.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-white/5"
              >
                <span className="w-[4.5rem] shrink-0 text-[10px] leading-tight text-zinc-500 sm:w-24 sm:text-xs">{formatDateTime(it.createdAt)}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {gameName(it.game)}
                  {it.isRescue && <span className="ml-1 rounded bg-sky-800 px-1 text-[10px]">Rettung</span>}
                  {it.freeSpins && <span className="ml-1 rounded bg-emerald-800 px-1 text-[10px]">FS</span>}
                  {it.gamble && (
                    <span className={`ml-1 rounded px-1 text-[10px] ${it.gamble.result === "lost" ? "bg-rose-900" : "bg-amber-800"}`}>
                      {it.gamble.mode === "cards" ? "Karten" : "Leiter"} {GAMBLE_RESULT[it.gamble.result ?? ""] ?? "offen"}
                    </span>
                  )}
                </span>
                <span className="w-14 text-right font-mono text-xs text-zinc-400">{it.betCents > 0 ? `−${formatCredits(it.betCents)}` : "frei"}</span>
                <span className={`w-20 text-right font-mono font-bold ${win > 0 ? "text-emerald-400" : "text-zinc-500"}`}>
                  {it.status === "open" ? "offen" : `+${formatCredits(win)}`}
                </span>
              </button>
              {isOpen && (
                <div className="border-t border-white/5 px-3 py-3 text-xs text-zinc-300">
                  <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                    <span>Einsatz (nominal): {formatCredits(it.stakeCents)}</span>
                    <span>Gewinn vor Risiko: {formatCredits(it.baseWinCents)}</span>
                    {it.finalWinCents !== null && <span>Endgewinn: {formatCredits(it.finalWinCents)}</span>}
                  </div>
                  {it.grid && (
                    <div className="grid w-48 grid-cols-5 gap-0.5 rounded bg-zinc-800 p-0.5">
                      {[0, 1, 2].map((row) =>
                        it.grid!.map((col, r) => (
                          <div key={`${r}-${row}`} className="aspect-square rounded-sm bg-zinc-200 p-0.5">
                            <SymbolIcon id={col[row]} />
                          </div>
                        )),
                      )}
                    </div>
                  )}
                  {it.freeSpins && (
                    <p className="mt-2">
                      {it.freeSpins.count} Freispiele mit {SYMBOL_NAMES[it.freeSpins.special] ?? it.freeSpins.special} –{" "}
                      {formatCredits(it.freeSpins.totalCents)}
                    </p>
                  )}
                  {it.roulette && (
                    <div className="space-y-1">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full font-bold text-white ${colorOf(it.roulette.number) === "red" ? "bg-red-700" : colorOf(it.roulette.number) === "black" ? "bg-zinc-950 ring-1 ring-zinc-600" : "bg-green-700"}`}
                      >
                        {it.roulette.number}
                      </span>
                      <ul className="mt-1 space-y-0.5">
                        {it.roulette.bets.map((b, i) => (
                          <li key={i}>
                            {BET_LABEL[b.type as BetType] ?? b.type}
                            {b.numbers.length <= 6 && ` (${b.numbers.join(", ")})`}: {formatCredits(b.amountCents)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {cursor && (
        <button onClick={more} disabled={loading} className="w-full rounded-xl bg-zinc-800 py-2 text-sm font-semibold hover:bg-zinc-700 disabled:opacity-50">
          {loading ? "Lädt …" : "Mehr laden"}
        </button>
      )}
    </section>
  );
}
