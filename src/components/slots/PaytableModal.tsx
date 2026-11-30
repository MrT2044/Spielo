"use client";

import { Modal } from "@/components/ui/Modal";
import { SymbolIcon, SYMBOL_NAMES } from "@/components/symbols";
import { PAYLINES } from "@/games/slots/paylines";
import { formatCredits } from "@/lib/money";
import type { MachineInfo } from "./machine-info";

export function PaytableModal({ info, stakeCents, onClose }: { info: MachineInfo; stakeCents: number; onClose: () => void }) {
  const lineBet = stakeCents / info.lines;
  const entries = Object.entries(info.paytable);
  return (
    <Modal title={`Gewinnplan – ${info.displayName}`} onClose={onClose}>
      <p className="mb-3 text-xs text-zinc-400">
        Werte für {formatCredits(stakeCents)} Einsatz ({info.lines} Linien à {formatCredits(lineBet)}). Linien zahlen von
        links nach rechts ab Walze 1, nur der höchste Gewinn pro Linie.
      </p>
      <ul className="space-y-2">
        {entries.map(([sym, pays]) => (
          <li key={sym} className="flex items-center gap-3 rounded-lg bg-white/5 p-2">
            <div className="h-12 w-12 shrink-0 rounded-md bg-white/90 p-0.5">
              <SymbolIcon id={sym} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{SYMBOL_NAMES[sym] ?? sym}</div>
              <div className="flex flex-wrap gap-x-3 text-xs text-zinc-300">
                {([5, 4, 3, 2] as const).map((n) =>
                  pays[n] ? (
                    <span key={n}>
                      {n}× <b className="text-amber-300">{formatCredits(pays[n]! * lineBet)}</b>
                    </span>
                  ) : null,
                )}
              </div>
            </div>
          </li>
        ))}
        {info.scatter && (
          <li className="flex items-center gap-3 rounded-lg bg-amber-500/10 p-2 ring-1 ring-amber-500/30">
            <div className="h-12 w-12 shrink-0 rounded-md bg-white/90 p-0.5">
              <SymbolIcon id={info.scatter.symbol} />
            </div>
            <div className="text-xs text-zinc-300">
              <div className="text-sm font-semibold text-zinc-100">{SYMBOL_NAMES[info.scatter.symbol]} – Scatter</div>
              Zahlt überall × Gesamteinsatz:{" "}
              {([5, 4, 3] as const).map((n) =>
                info.scatter!.pays[n] ? (
                  <span key={n} className="mr-2">
                    {n}× <b className="text-amber-300">{formatCredits(info.scatter!.pays[n]! * stakeCents)}</b>
                  </span>
                ) : null,
              )}
            </div>
          </li>
        )}
      </ul>
      {info.rules.length > 0 && (
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-zinc-300">
          {info.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
      <h3 className="mb-2 mt-4 text-sm font-bold">Gewinnlinien</h3>
      <div className="grid grid-cols-5 gap-2">
        {PAYLINES.slice(0, info.lines).map((p, i) => (
          <div key={i} className="rounded bg-black p-1">
            <svg viewBox="0 0 50 30" className="w-full">
              {[0, 1, 2].map((row) =>
                [0, 1, 2, 3, 4].map((reel) => (
                  <rect key={`${row}-${reel}`} x={reel * 10 + 1} y={row * 10 + 1} width={8} height={8} fill={p[reel] === row ? "#ffd000" : "#333"} />
                )),
              )}
            </svg>
            <div className="text-center text-[10px] text-zinc-400">{i + 1}</div>
          </div>
        ))}
      </div>
      <h3 className="mb-1 mt-4 text-sm font-bold">Risiko</h3>
      <p className="text-xs text-zinc-400">
        Nach einem Gewinn: <b>Annehmen</b>, <b>Karten-Risiko</b> (Rot/Schwarz, Treffer verdoppelt, max. 5× bis 500,00)
        oder <b>Risikoleiter</b> (Einstieg auf der höchsten Stufe ≤ Gewinn, Rest wird ausgezahlt; jeder Schritt gelingt
        mit Wahrscheinlichkeit aktuelle ÷ nächste Stufe – fair, ohne versteckten Hausvorteil).
      </p>
    </Modal>
  );
}
