import localFont from "next/font/local";
import { formatCredits } from "@/lib/money";

// DSEG7 (SIL Open Font License), lokal eingebunden – siehe src/fonts/DSEG-LICENSE.txt
const dseg = localFont({ src: "../../fonts/DSEG7Classic-Bold.woff2", display: "swap", variable: "--font-led" });

type Color = "red" | "amber" | "green";
const colors: Record<Color, string> = {
  red: "text-red-500 [text-shadow:0_0_6px_rgba(239,68,68,0.9)]",
  amber: "text-amber-400 [text-shadow:0_0_6px_rgba(251,191,36,0.9)]",
  green: "text-emerald-400 [text-shadow:0_0_6px_rgba(52,211,153,0.9)]",
};

/** 7-Segment-Anzeige. Ziffern in DSEG7, Trennzeichen (Punkt/Komma) in normaler Schrift. */
export function LedDigits({ text, color = "red", className = "" }: { text: string; color?: Color; className?: string }) {
  return (
    <span className={`${dseg.className} inline-flex items-baseline whitespace-nowrap ${colors[color]} ${className}`}>
      {text.split("").map((ch, i) =>
        /[0-9-]/.test(ch) ? (
          <span key={i}>{ch}</span>
        ) : (
          <span key={i} className="font-sans font-black" style={{ fontSize: "0.9em", margin: "0 -0.05em" }}>
            {ch}
          </span>
        ),
      )}
    </span>
  );
}

export function LedDisplay({
  label,
  cents,
  color = "red",
  size = "md",
}: {
  label: string;
  cents: number;
  color?: Color;
  size?: "sm" | "md" | "lg";
}) {
  const sz = size === "lg" ? "text-2xl sm:text-3xl" : size === "sm" ? "text-sm" : "text-lg sm:text-xl";
  return (
    <div className="flex min-w-0 flex-col items-stretch rounded-md border border-zinc-800 bg-black px-2 py-1 shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)]">
      <span className="text-[10px] font-bold tracking-widest text-zinc-500">{label}</span>
      <LedDigits text={formatCredits(cents)} color={color} className={`justify-end ${sz}`} />
    </div>
  );
}
