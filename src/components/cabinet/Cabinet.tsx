import type { ReactNode } from "react";

export type CabinetTheme = {
  /** Leuchtrand-Farbe (CSS) */
  glow: string;
  /** Zweite Akzentfarbe für Verlauf */
  accent: string;
  /** Logo-Textfarbe */
  logo: string;
};

export const THEMES: Record<string, CabinetTheme> = {
  classic: { glow: "#ff3b1f", accent: "#ffae00", logo: "#ffd34d" },
  book: { glow: "#18c07a", accent: "#e0b440", logo: "#f3d27a" },
  multiwild: { glow: "#b13bff", accent: "#ff3ea5", logo: "#ff9df0" },
  roulette: { glow: "#1fa34a", accent: "#e0b440", logo: "#ffe08a" },
};

/** Automaten-Gehäuse mit Chromrahmen, Leuchtrand und Top-Display. */
export function Cabinet({
  theme,
  title,
  subtitle,
  children,
}: {
  theme: CabinetTheme;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div
      className="relative mx-auto w-full max-w-[900px] rounded-[28px] p-[3px]"
      style={{
        background: `linear-gradient(160deg, ${theme.glow}, ${theme.accent} 45%, ${theme.glow})`,
        boxShadow: `0 0 24px ${theme.glow}88, 0 0 64px ${theme.glow}33`,
      }}
    >
      <div className="rounded-[26px] bg-gradient-to-b from-zinc-300 via-zinc-500 to-zinc-700 p-[6px]">
        <div className="rounded-[22px] bg-gradient-to-b from-zinc-900 to-black p-2 sm:p-3">
          <TopDisplay theme={theme} title={title} subtitle={subtitle} />
          {children}
        </div>
      </div>
    </div>
  );
}

export function TopDisplay({ theme, title, subtitle }: { theme: CabinetTheme; title: string; subtitle?: string }) {
  return (
    <div
      className="relative mb-2 overflow-hidden rounded-xl border border-white/10 px-3 py-2 text-center sm:py-3"
      style={{ background: `radial-gradient(ellipse at 50% 120%, ${theme.glow}55, #000 70%)` }}
    >
      <div
        className="text-2xl font-black uppercase italic tracking-wider sm:text-4xl"
        style={{
          color: theme.logo,
          textShadow: `0 0 6px ${theme.logo}, 0 0 18px ${theme.glow}, 0 2px 0 #000`,
          WebkitTextStroke: "1px rgba(0,0,0,0.6)",
        }}
      >
        {title}
      </div>
      {subtitle && <div className="text-[10px] font-bold tracking-[0.3em] text-zinc-400 sm:text-xs">{subtitle}</div>}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/10 to-transparent" />
    </div>
  );
}
