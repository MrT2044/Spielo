"use client";

import { LedDigits } from "@/components/cabinet/LedDisplay";
import { MachineButton } from "@/components/cabinet/MachineButton";
import { formatCredits } from "@/lib/money";
import { PlayingCard, type CardData } from "./PlayingCard";

/** Karten-Risiko als Ebene über dem Walzenfenster. */
export function CardGamble({
  amountCents,
  card,
  history,
  busy,
  canPlay,
  message,
  onGuess,
}: {
  amountCents: number;
  card: CardData | null;
  history: CardData[];
  busy: boolean;
  canPlay: boolean;
  message: string | null;
  onGuess: (c: "red" | "black") => void;
}) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 rounded-lg sm:gap-2 bg-[radial-gradient(ellipse_at_center,#0b3d1e,#020a05)] p-2">
      <div className="flex w-full items-center justify-between px-1 text-[10px] font-bold tracking-widest text-emerald-200/80">
        <span>KARTEN-RISIKO</span>
        <span>
          BEI TREFFER: <LedDigits text={formatCredits(amountCents * 2)} color="green" className="text-xs" />
        </span>
      </div>
      <div className="flex items-center gap-3">
        <MachineButton color="red" disabled={busy || !canPlay} onClick={() => onGuess("red")} className="w-[4.5rem] sm:w-24">
          Rot
        </MachineButton>
        <div className={busy ? "animate-pulse" : ""}>
          <PlayingCard card={busy ? null : card} />
        </div>
        <MachineButton color="white" disabled={busy || !canPlay} onClick={() => onGuess("black")} className="w-[4.5rem] !from-zinc-500 !via-zinc-800 !to-black !text-white sm:w-24">
          Schwarz
        </MachineButton>
      </div>
      <div className="min-h-4 text-center text-xs font-bold text-amber-200 sm:text-sm" role="status">
        {message}
      </div>
      <div className="flex items-center gap-1" aria-label="Letzte Karten">
        {history.length === 0 && <span className="text-[10px] text-zinc-500">Noch keine Karten</span>}
        {history.map((c, i) => (
          <PlayingCard key={i} card={c} small />
        ))}
      </div>
    </div>
  );
}
