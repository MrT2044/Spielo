"use client";

import { useEffect } from "react";
import { LedDigits } from "@/components/cabinet/LedDisplay";
import { useCountUp } from "@/hooks/useCountUp";
import { formatCredits } from "@/lib/money";

export function BigWinOverlay({ cents, stakeCents, onClose }: { cents: number; stakeCents: number; onClose: () => void }) {
  const { value, countTo } = useCountUp(0);
  useEffect(() => {
    void countTo(cents, 2500);
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, [cents, countTo, onClose]);
  const x = Math.round(cents / stakeCents);
  return (
    <button
      onClick={onClose}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/85 backdrop-blur-sm"
      aria-label="Großer Gewinn – schließen"
    >
      <div className="animate-pop text-5xl font-black italic tracking-wider text-amber-300 neon-text sm:text-7xl">
        {x >= 200 ? "MEGA GEWINN" : x >= 100 ? "SUPER GEWINN" : "GROSSER GEWINN"}
      </div>
      <LedDigits text={formatCredits(value)} color="amber" className="text-5xl sm:text-7xl" />
      <div className="text-lg font-bold text-zinc-300">{x}× Einsatz</div>
      <div className="text-xs text-zinc-500">Tippen zum Schließen</div>
    </button>
  );
}
