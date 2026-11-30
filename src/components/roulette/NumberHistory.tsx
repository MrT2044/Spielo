import { colorOf } from "@/games/roulette/wheel";

const BG = { red: "bg-red-700", black: "bg-zinc-900 ring-1 ring-zinc-600", green: "bg-green-700" };

export function NumberHistory({ numbers }: { numbers: number[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1" aria-label="Letzte Zahlen">
      {numbers.length === 0 && <span className="text-xs text-zinc-500">Noch keine Zahlen</span>}
      {numbers.map((n, i) => (
        <span
          key={i}
          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${BG[colorOf(n)]} ${i === 0 ? "scale-110 ring-2 ring-amber-300" : "opacity-90"}`}
        >
          {n}
        </span>
      ))}
    </div>
  );
}
