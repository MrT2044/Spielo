"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { parseCredits } from "@/lib/money";

export type AutoConfig = {
  spins: number;
  stopOnFreeSpins: boolean;
  stopWinCents: number | null;
  stopBalanceCents: number | null;
};

export function AutostartModal({
  onStart,
  onClose,
  hasFreeSpins,
}: {
  onStart: (c: AutoConfig) => void;
  onClose: () => void;
  hasFreeSpins: boolean;
}) {
  const [spins, setSpins] = useState(25);
  const [stopFs, setStopFs] = useState(true);
  const [win, setWin] = useState("");
  const [bal, setBal] = useState("");

  return (
    <Modal title="Autostart" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <div className="mb-2 text-sm text-zinc-300">Anzahl Spins</div>
          <div className="grid grid-cols-4 gap-2">
            {[10, 25, 50, 100].map((n) => (
              <button
                key={n}
                onClick={() => setSpins(n)}
                className={`rounded-lg py-2 font-bold ${spins === n ? "bg-amber-400 text-black" : "bg-zinc-800 text-zinc-200"}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        {hasFreeSpins && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-amber-400" checked={stopFs} onChange={(e) => setStopFs(e.target.checked)} />
            Stopp bei Freispielen
          </label>
        )}
        <label className="block text-sm">
          Stopp bei Gewinn ab (Credits, optional)
          <input
            inputMode="decimal"
            value={win}
            onChange={(e) => setWin(e.target.value)}
            placeholder="z. B. 20,00"
            className="mt-1 w-full rounded-lg border border-zinc-700 bg-black px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          Stopp wenn Guthaben unter (Credits, optional)
          <input
            inputMode="decimal"
            value={bal}
            onChange={(e) => setBal(e.target.value)}
            placeholder="z. B. 50,00"
            className="mt-1 w-full rounded-lg border border-zinc-700 bg-black px-3 py-2"
          />
        </label>
        <p className="text-xs text-zinc-500">Im Autostart werden Gewinne automatisch angenommen (kein Risiko).</p>
        <Button
          className="w-full"
          onClick={() =>
            onStart({
              spins,
              stopOnFreeSpins: hasFreeSpins && stopFs,
              stopWinCents: win.trim() ? parseCredits(win) : null,
              stopBalanceCents: bal.trim() ? parseCredits(bal) : null,
            })
          }
        >
          Autostart starten
        </Button>
      </div>
    </Modal>
  );
}
