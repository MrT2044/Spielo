import type { ButtonHTMLAttributes, CSSProperties } from "react";

type Color = "green" | "red" | "yellow" | "blue" | "white" | "purple" | "orange";

/** Lampen-Farben: dunkel (aus), hell (an), Kern, Glühen, Schrift. */
const LENS: Record<Color, { off: string; on: string; core: string; glow: string; text: string }> = {
  green: { off: "#0f3d16", on: "#2fd157", core: "#c9ffd6", glow: "#35ff6a", text: "#05200a" },
  red: { off: "#4a0b0b", on: "#ff3030", core: "#ffd0c4", glow: "#ff4040", text: "#2a0000" },
  yellow: { off: "#4a3a06", on: "#ffc61a", core: "#fff6c9", glow: "#ffd23f", text: "#2a1d00" },
  orange: { off: "#4a2205", on: "#ff8a1a", core: "#ffe2c4", glow: "#ff9a33", text: "#2a1000" },
  blue: { off: "#0a2148", on: "#2f8bff", core: "#d4e8ff", glow: "#4aa0ff", text: "#001433" },
  white: { off: "#3a3a3a", on: "#e9e9e9", core: "#ffffff", glow: "#ffffff", text: "#111" },
  purple: { off: "#2c0c45", on: "#b04dff", core: "#f0d9ff", glow: "#c06bff", text: "#1a0030" },
};

/**
 * Beleuchtete Automaten-Taste: Chromrahmen, transluzente Kunststoff-Linse mit Innenbeleuchtung.
 * Verfügbar = Lampe an, nicht verfügbar = Lampe aus. `lit` = zusätzlich pulsierend (Aufforderung).
 */
export function MachineButton({
  color = "white",
  big = false,
  lit = false,
  className = "",
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { color?: Color; big?: boolean; lit?: boolean }) {
  const c = LENS[color];
  const on = !disabled;
  const lens: CSSProperties = on
    ? {
        background: `radial-gradient(ellipse at 50% 35%, ${c.core} 0%, ${c.on} 45%, ${c.on} 70%, ${c.off} 135%)`,
        color: c.text,
        boxShadow: `inset 0 -3px 6px rgba(0,0,0,0.35), inset 0 2px 3px rgba(255,255,255,0.6), 0 0 ${lit ? 22 : 10}px ${c.glow}${lit ? "cc" : "66"}`,
        textShadow: "0 1px 0 rgba(255,255,255,0.35)",
      }
    : {
        background: `radial-gradient(ellipse at 50% 35%, ${c.off} 0%, #0b0b0b 140%)`,
        color: "rgba(255,255,255,0.3)",
        boxShadow: "inset 0 -3px 6px rgba(0,0,0,0.6), inset 0 2px 3px rgba(255,255,255,0.08)",
      };
  return (
    <button
      type="button"
      {...props}
      disabled={disabled}
      className={`relative select-none rounded-[12px] bg-[linear-gradient(180deg,#f4f4f5,#a1a1aa_45%,#52525b_55%,#d4d4d8)] p-[3px] shadow-[0_5px_0_#18181b,0_7px_12px_rgba(0,0,0,0.7)] transition-[transform,box-shadow] duration-75 active:translate-y-[4px] active:shadow-[0_1px_0_#18181b,0_2px_4px_rgba(0,0,0,0.7)] disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${className}`}
    >
      <span
        className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-[9px] font-black uppercase leading-tight tracking-wide ${big ? "min-h-14 px-2 text-base sm:text-lg" : "min-h-11 px-1.5 text-[10px] sm:text-xs"} ${lit && on ? "animate-[lampPulse_0.9s_ease-in-out_infinite]" : ""}`}
        style={lens}
      >
        <span className="pointer-events-none absolute inset-x-1 top-0.5 h-[42%] rounded-t-[7px] bg-gradient-to-b from-white/55 to-white/0" />
        <span className="relative">{children}</span>
      </span>
    </button>
  );
}
