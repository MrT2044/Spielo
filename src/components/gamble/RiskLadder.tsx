"use client";

import { LADDER_STEPS_CENTS } from "@/lib/config";
import { formatCredits } from "@/lib/money";
import { LedDigits } from "@/components/cabinet/LedDisplay";
import { MachineButton } from "@/components/cabinet/MachineButton";

function short(cents: number) {
  // Leiterfelder kompakt: ganze Credits ohne ",00"
  return cents % 100 === 0 ? formatCredits(cents).replace(/,00$/, "") : formatCredits(cents);
}

/**
 * Große Risikoleiter als Overlay über dem Automaten (eigenes Design):
 * zwei Holme, Sprossen als Lampenfelder, aktuelle Stufe blinkt, Lauflicht zwischen aktueller und nächster Stufe.
 */
export function RiskLadder({
  index,
  chase,
  amountCents,
  message,
  busy,
  canClimb,
  outcome,
  onClimb,
  onCollect,
}: {
  index: number | null;
  chase: boolean;
  amountCents: number;
  message: string | null;
  busy: boolean;
  canClimb: boolean;
  outcome: "won" | "lost" | "top" | null;
  onClimb: () => void;
  onCollect: () => void;
}) {
  const steps = [...LADDER_STEPS_CENTS].map((v, i) => ({ v, i })).reverse();
  const top = LADDER_STEPS_CENTS.length - 1;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 backdrop-blur-[3px]" role="dialog" aria-label="Risikoleiter">
    <div className="flex h-[min(90dvh,780px)] w-[min(94vw,440px)] flex-col items-center rounded-[22px] border-2 border-amber-500/60 bg-[radial-gradient(ellipse_at_50%_0%,#3a1606,#0a0503_70%)] p-3 shadow-[0_0_40px_rgba(255,160,0,0.35)] animate-pop">
      <div className="mb-1 text-center text-lg font-black italic tracking-[0.2em] text-amber-300 neon-text sm:text-2xl">RISIKOLEITER</div>
      <div className="flex min-h-0 w-full flex-1 justify-center">
        <div className="relative flex w-[min(80%,340px)] flex-col">
          {/* Holme */}
          <div className="absolute inset-y-0 left-0 w-3 rounded-full bg-[linear-gradient(90deg,#6b4a12,#f3d27a_35%,#fff3c4_50%,#c99a3a_70%,#5a3c0c)] shadow-[0_0_8px_rgba(0,0,0,0.8)] sm:w-4" />
          <div className="absolute inset-y-0 right-0 w-3 rounded-full bg-[linear-gradient(90deg,#6b4a12,#f3d27a_35%,#fff3c4_50%,#c99a3a_70%,#5a3c0c)] shadow-[0_0_8px_rgba(0,0,0,0.8)] sm:w-4" />
          <div className="flex flex-1 flex-col gap-[3px] px-4 py-1 sm:px-5">
            {steps.map(({ v, i }) => {
              const isCur = index === i;
              const isNext = chase && index !== null && i === index + 1;
              const below = index !== null && i < index;
              const warm = i % 2 === 0;
              const lampOn = isCur || isNext || below;
              const base = lampOn
                ? warm
                  ? "bg-[radial-gradient(ellipse_at_50%_40%,#fff2b0,#ffb300_55%,#b35900)] text-black"
                  : "bg-[radial-gradient(ellipse_at_50%_40%,#ffd9c2,#ff5a1f_55%,#8a1a00)] text-black"
                : i === top
                  ? "bg-[radial-gradient(ellipse_at_50%_40%,#5a1010,#200404)] text-red-300/80"
                  : "bg-[radial-gradient(ellipse_at_50%_40%,#2a2418,#0c0a06)] text-amber-100/35";
              const anim = isCur
                ? chase
                  ? "animate-[chaseA_0.16s_steps(1,end)_infinite]"
                  : "animate-[ladderBlink_0.55s_ease-in-out_infinite] shadow-[0_0_14px_#ffb300]"
                : isNext
                  ? "animate-[chaseB_0.16s_steps(1,end)_infinite]"
                  : "";
              return (
                <div
                  key={i}
                  className={`relative flex min-h-0 flex-1 items-center justify-center rounded-[4px] border border-black/70 font-mono text-[11px] font-black tabular-nums leading-none shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] sm:text-sm ${base} ${anim} ${below ? "opacity-70" : ""}`}
                >
                  {i === top ? `${short(v)} · MAX` : short(v)}
                  {isCur && !chase && <span className="absolute left-1 text-[10px]">▶</span>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-2 flex w-full max-w-[420px] flex-col items-center gap-2">
        <div className="flex items-center gap-2 rounded-md bg-black px-3 py-1 ring-1 ring-amber-500/40">
          <span className="text-[10px] font-bold tracking-widest text-zinc-400">GEWINN</span>
          <LedDigits text={formatCredits(amountCents)} color={outcome === "lost" ? "red" : "amber"} className="text-xl sm:text-2xl" />
        </div>
        <div className="min-h-5 text-center text-sm font-black text-amber-200" role="status">
          {message}
        </div>
        <div className="grid w-full grid-cols-2 gap-2">
          <MachineButton color="green" disabled={busy || outcome !== null || amountCents === 0} onClick={onCollect}>
            Annehmen
          </MachineButton>
          <MachineButton
            color="yellow"
            big
            lit={!busy && canClimb && outcome === null}
            disabled={busy || !canClimb || outcome !== null}
            onClick={onClimb}
          >
            Risiko ▲
          </MachineButton>
        </div>
      </div>
    </div>
    </div>
  );
}
