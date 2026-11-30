"use client";

import { useEffect, useRef, useState } from "react";
import { LADDER_STEPS_CENTS } from "@/lib/config";
import { playSound } from "@/hooks/useSound";
import { formatCredits } from "@/lib/money";
import { LedDigits } from "@/components/cabinet/LedDisplay";
import { MachineButton } from "@/components/cabinet/MachineButton";

function short(cents: number) {
  return formatCredits(cents);
}

/**
 * Große Risikoleiter als Overlay über dem Automaten (eigenes Design):
 * zwei Holme, Sprossen als Lampenfelder, aktuelle Stufe blinkt, Lauflicht zwischen aktueller und nächster Stufe.
 */
export type LadderClimbResult = { won: boolean; commit: () => Promise<void> };

const TOGGLE_MS = 230;

export function RiskLadder({
  index,
  amountCents,
  message,
  busy,
  canClimb,
  outcome,
  onClimb,
  onCollect,
}: {
  index: number | null;
  amountCents: number;
  message: string | null;
  busy: boolean;
  canClimb: boolean;
  outcome: "won" | "lost" | "top" | null;
  onClimb: () => Promise<LadderClimbResult | null>;
  onCollect: () => void;
}) {
  // Lauflicht springt dauerhaft zwischen aktueller und nächster Stufe; Drücken "stoppt" es.
  // Das Ergebnis kommt vom Server – das Licht bleibt auf dem passenden Feld stehen.
  const [up, setUp] = useState(false);
  const upRef = useRef(false);
  const [final, setFinal] = useState<"up" | "down" | null>(null);
  const [pressed, setPressed] = useState(false);
  const chasing = canClimb && outcome === null && final === null && index !== null;

  useEffect(() => {
    if (!chasing) return;
    const id = setInterval(() => {
      upRef.current = !upRef.current;
      setUp(upRef.current);
      playSound("ladderSoft");
    }, TOGGLE_MS);
    return () => clearInterval(id);
  }, [chasing, index]);

  async function press() {
    if (pressed || !chasing) return;
    setPressed(true);
    playSound("click");
    const res = await onClimb();
    if (!res) {
      setPressed(false);
      return;
    }
    // warten, bis das Lauflicht auf dem Ergebnisfeld steht, dann einrasten
    await new Promise<void>((resolve) => {
      const check = () => (upRef.current === res.won ? resolve() : setTimeout(check, 15));
      check();
    });
    setFinal(res.won ? "up" : "down");
    playSound(res.won ? "ladderWin" : "lose");
    await new Promise((r) => setTimeout(r, res.won ? 450 : 700));
    await res.commit();
    upRef.current = false;
    setUp(false);
    setFinal(null);
    setPressed(false);
  }
  const chase = chasing || pressed;
  const steps = [...LADDER_STEPS_CENTS].map((v, i) => ({ v, i })).reverse();
  // Felder: dunkel mit Goldrahmen; aktuelle Stufe leuchtet gelb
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
          <div className="flex flex-1 flex-col gap-[5px] px-5 py-1 sm:px-6">
            {steps.map(({ v, i }) => {
              const isCur = index === i;
              const isNext = index !== null && i === index + 1;
              let lit: boolean;
              let lost = false;
              if (final === "up") lit = isNext;
              else if (final === "down") {
                lit = isCur;
                lost = isCur;
              } else if (chase) lit = up ? isNext : isCur;
              else lit = isCur;
              const anim = !chase && !final && isCur ? "animate-[ladderBlink_0.55s_ease-in-out_infinite]" : "";
              return (
                // Goldrahmen
                <div
                  key={i}
                  className={`flex min-h-0 flex-1 rounded-[5px] bg-[linear-gradient(180deg,#ffe8a0,#d99a1c_35%,#8a4e08_70%,#c98a1a)] p-[3px] shadow-[0_2px_3px_rgba(0,0,0,0.7)] ${lit ? "shadow-[0_0_16px_#ffd21f]" : ""} ${anim}`}
                >
                  <div
                    className={`relative flex flex-1 items-center justify-center rounded-[3px] text-lg font-black leading-none tracking-wide tabular-nums sm:text-xl ${
                      lost
                        ? "bg-[linear-gradient(180deg,#ffb0a0,#e02a10_50%,#8a1000)] text-black"
                        : lit
                        ? "bg-[linear-gradient(180deg,#fff6b0,#ffd21f_45%,#f0a800)] text-black"
                        : "bg-[linear-gradient(180deg,#1a1408,#000_40%)] text-[#ffd21f]"
                    } shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]`}
                    style={{ fontFamily: "Impact, 'Arial Black', ui-sans-serif, sans-serif" }}
                  >
                    {short(v)}
                    {i === top && <span className="absolute right-2 text-[10px] font-bold tracking-widest opacity-80">MAX</span>}
                    {isCur && !chase && !final && <span className="absolute left-2 text-xs">▶</span>}
                  </div>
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
          <MachineButton color="green" disabled={busy || pressed || outcome !== null || amountCents === 0} onClick={onCollect}>
            Annehmen
          </MachineButton>
          <MachineButton
            color="yellow"
            big
            lit={chasing && !pressed}
            disabled={busy || pressed || !chasing}
            onClick={press}
          >
            Risiko ▲
          </MachineButton>
        </div>
      </div>
    </div>
    </div>
  );
}
