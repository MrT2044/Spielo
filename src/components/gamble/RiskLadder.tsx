"use client";

import { LADDER_STEPS_CENTS } from "@/lib/config";
import { formatCredits } from "@/lib/money";

/**
 * Senkrechte Leuchtfeld-Leiter. `index` = aktuelle Stufe (blinkt), `chase` = Lauflicht zwischen index und index+1.
 * `entryHint` = Stufe, auf der man mit dem aktuellen Gewinn einsteigen würde.
 */
export function RiskLadder({
  index,
  chase,
  entryHint,
  active,
}: {
  index: number | null;
  chase: boolean;
  entryHint: number | null;
  active: boolean;
}) {
  const steps = [...LADDER_STEPS_CENTS].map((v, i) => ({ v, i })).reverse();
  return (
    <div
      className={`flex h-full flex-col gap-[2px] rounded-md bg-black p-[3px] ring-1 ${active ? "ring-amber-400/70" : "ring-white/10"}`}
      aria-label="Risikoleiter"
    >
      {steps.map(({ v, i }) => {
        const isCur = index === i;
        const isNext = chase && index !== null && i === index + 1;
        const below = index !== null && i < index;
        const hint = !active && entryHint === i;
        const top = i === LADDER_STEPS_CENTS.length - 1;
        return (
          <div
            key={i}
            className={`flex flex-1 items-center justify-end rounded-[3px] px-1 font-mono text-[8px] leading-none font-bold tabular-nums sm:text-[10px] ${
              isCur
                ? "animate-blink bg-amber-400 text-black shadow-[0_0_8px_#fbbf24]"
                : isNext
                  ? "animate-[blink_0.15s_linear_infinite] bg-amber-300/80 text-black"
                  : below
                    ? "bg-amber-900/50 text-amber-200/70"
                    : hint
                      ? "bg-sky-900/60 text-sky-200"
                      : top
                        ? "bg-red-950 text-red-300"
                        : "bg-zinc-900 text-zinc-500"
            }`}
          >
            {formatCredits(v)}
          </div>
        );
      })}
    </div>
  );
}
