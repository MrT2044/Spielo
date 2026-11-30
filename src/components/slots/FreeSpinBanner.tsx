"use client";

import { useEffect, useState } from "react";
import { SymbolIcon, SYMBOL_NAMES } from "@/components/symbols";
import { LedDigits } from "@/components/cabinet/LedDisplay";
import { formatCredits } from "@/lib/money";

/** Laufende Freispiel-Anzeige unter den Walzen. */
export function FreeSpinBanner({ special, index, total, winCents }: { special: string; index: number; total: number; winCents: number }) {
  return (
    <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-gradient-to-r from-emerald-900 via-emerald-700 to-emerald-900 px-3 py-1.5 ring-1 ring-amber-400/60">
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 rounded bg-amber-100 p-0.5">
          <SymbolIcon id={special} />
        </div>
        <span className="text-sm font-black text-amber-200">
          FREISPIEL {index} / {total}
        </span>
      </div>
      <LedDigits text={formatCredits(winCents)} color="amber" className="text-lg" />
    </div>
  );
}

/** Intro: Buch blättert, Sondersymbol wird gezeigt. */
export function FreeSpinIntro({ special, count, symbols }: { special: string; count: number; symbols: string[] }) {
  const pool = symbols.filter((s) => s !== "codex");
  const [shown, setShown] = useState(pool[0]);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i++;
      setShown(pool[i % pool.length]);
    }, 110);
    const t = setTimeout(() => {
      clearInterval(id);
      setShown(special);
      setDone(true);
    }, 1500);
    return () => {
      clearInterval(id);
      clearTimeout(t);
    };
  }, [special]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 rounded-lg bg-[radial-gradient(ellipse_at_center,#14532d,#020a05)]">
      <div className="text-xl font-black tracking-wider text-amber-300 neon-text sm:text-3xl">{count} FREISPIELE</div>
      <div className="relative flex h-28 w-44 items-center justify-center sm:h-36 sm:w-56">
        {/* aufgeschlagenes Buch */}
        <div className="absolute inset-0 flex">
          <div className="flex-1 rounded-l-lg border-4 border-r-0 border-amber-800 bg-gradient-to-r from-amber-200 to-amber-50" />
          <div className="flex-1 rounded-r-lg border-4 border-l-0 border-amber-800 bg-gradient-to-l from-amber-200 to-amber-50" />
        </div>
        <div className={`relative h-20 w-20 sm:h-28 sm:w-28 ${done ? "animate-pop" : ""}`}>
          <SymbolIcon id={shown} />
        </div>
      </div>
      <div className="h-5 text-sm font-bold text-amber-100">{done ? `Sondersymbol: ${SYMBOL_NAMES[special] ?? special}` : ""}</div>
    </div>
  );
}
