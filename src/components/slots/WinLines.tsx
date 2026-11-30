"use client";

import { PAYLINES } from "@/games/slots/paylines";
import type { LineWin } from "@/games/slots/types";

const COLORS = ["#ffd000", "#ff3b8d", "#3bf0ff", "#7dff3b", "#ff8a00", "#b57bff", "#ff4d4d", "#4dffb8", "#fff", "#5ea0ff"];

/** Zeichnet Gewinnlinien als farbige Linie über die Walzen (Koordinaten: Zelle = 100×100). */
export function WinLines({ wins }: { wins: LineWin[] }) {
  if (wins.length === 0) return null;
  return (
    <svg
      className="pointer-events-none absolute inset-[3px] z-[2]"
      viewBox="0 0 500 300"
      preserveAspectRatio="none"
      aria-hidden
    >
      {wins.map((w) => {
        const pts = PAYLINES[w.line - 1].map((row, reel) => `${reel * 100 + 50},${row * 100 + 50}`).join(" ");
        const color = COLORS[(w.line - 1) % COLORS.length];
        return (
          <g key={w.line} className="animate-pop">
            <polyline points={pts} fill="none" stroke="#000" strokeWidth={9} strokeLinejoin="round" opacity={0.55} />
            <polyline points={pts} fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round" />
          </g>
        );
      })}
    </svg>
  );
}
