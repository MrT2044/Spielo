"use client";

import { useState } from "react";
import { formatCredits } from "@/lib/money";
import { formatDateTime, gameName } from "@/lib/game-names";
import type { LeaderboardType, LeaderRow } from "@/server/stats-service";

const TABS: { id: LeaderboardType; label: string }[] = [
  { id: "balance", label: "Guthaben" },
  { id: "bigwin", label: "Größter Gewinn" },
  { id: "multiplier", label: "Größter Multiplikator" },
];

const MEDAL = ["🥇", "🥈", "🥉"];

export function LeaderboardView({ me, data }: { me: string; data: Record<LeaderboardType, LeaderRow[]> }) {
  const [tab, setTab] = useState<LeaderboardType>("balance");
  const rows = data[tab];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black tracking-wide text-amber-300">Rangliste</h1>
      <div className="flex gap-1 rounded-xl bg-zinc-900 p-1" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-lg px-2 py-2 text-xs font-bold sm:text-sm ${tab === t.id ? "bg-amber-400 text-black" : "text-zinc-400 hover:text-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl bg-zinc-900 p-6 text-center text-sm text-zinc-400">Noch keine Einträge – spiel eine Runde!</p>
      ) : (
        <ol className="space-y-2">
          {rows.map((r, i) => (
            <li
              key={r.userId}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 ${r.userId === me ? "bg-amber-500/15 ring-1 ring-amber-400/60" : "bg-zinc-900"}`}
            >
              <span className="w-8 text-center text-lg font-black text-zinc-400">{MEDAL[i] ?? i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">
                  {r.username} {r.userId === me && <span className="text-xs font-normal text-amber-300">(du)</span>}
                </div>
                {r.game && (
                  <div className="text-xs text-zinc-400">
                    {gameName(r.game)} · {formatDateTime(r.at!)}
                  </div>
                )}
              </div>
              <div className="text-right">
                {tab === "multiplier" ? (
                  <>
                    <div className="font-mono text-lg font-bold text-amber-300">{r.multiplier}×</div>
                    <div className="text-xs text-zinc-400">{formatCredits(r.valueCents)}</div>
                  </>
                ) : (
                  <div className="font-mono text-lg font-bold text-amber-300">{formatCredits(r.valueCents)}</div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
