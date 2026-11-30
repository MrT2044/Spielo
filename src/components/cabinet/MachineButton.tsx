import type { ButtonHTMLAttributes } from "react";

type Color = "green" | "red" | "yellow" | "blue" | "white" | "purple";

const COLORS: Record<Color, string> = {
  green: "from-lime-300 via-green-500 to-green-800 text-black",
  red: "from-rose-300 via-red-600 to-red-900 text-white",
  yellow: "from-yellow-200 via-amber-400 to-amber-700 text-black",
  blue: "from-sky-300 via-blue-600 to-blue-900 text-white",
  white: "from-white via-zinc-300 to-zinc-500 text-black",
  purple: "from-fuchsia-300 via-purple-600 to-purple-900 text-white",
};

/** Physisch wirkende Automaten-Taste mit Glanz und Druck-Effekt. */
export function MachineButton({
  color = "white",
  big = false,
  lit = false,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { color?: Color; big?: boolean; lit?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={`relative select-none rounded-xl bg-gradient-to-b font-black uppercase tracking-wide shadow-[0_4px_0_#000,0_6px_10px_rgba(0,0,0,0.6)] ring-1 ring-black/60 transition-[transform,box-shadow,filter] active:translate-y-[3px] active:shadow-[0_1px_0_#000] disabled:pointer-events-none disabled:opacity-35 disabled:saturate-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${COLORS[color]} ${big ? "min-h-14 px-2 text-base sm:text-lg" : "min-h-11 px-2 text-[11px] sm:text-xs"} ${lit ? "animate-pulse brightness-125" : ""} ${className}`}
    >
      <span className="pointer-events-none absolute inset-x-1 top-0.5 h-1/2 rounded-t-lg bg-gradient-to-b from-white/60 to-white/0" />
      <span className="relative leading-tight">{children}</span>
    </button>
  );
}
