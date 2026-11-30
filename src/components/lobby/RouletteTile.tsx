import Link from "next/link";
import { THEMES } from "@/components/cabinet/Cabinet";
import { Wheel } from "@/components/roulette/Wheel";

export function RouletteTile() {
  const t = THEMES.roulette;
  return (
    <Link
      href="/roulette"
      className="group block rounded-2xl p-[2px] transition hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      style={{ background: `linear-gradient(160deg, ${t.glow}, ${t.accent})`, boxShadow: `0 0 18px ${t.glow}55` }}
    >
      <div className="rounded-[14px] bg-gradient-to-b from-zinc-900 to-black p-3">
        <div className="mb-2 text-center text-xl font-black uppercase italic tracking-wider" style={{ color: t.logo, textShadow: `0 0 8px ${t.glow}` }}>
          Roulette
        </div>
        <div className="mx-auto aspect-square w-3/4">
          <Wheel highlight={null} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300">Europäisch</span>
          <span className="rounded px-1.5 py-0.5 text-[10px] font-bold text-black" style={{ background: t.accent }}>
            Eine Null
          </span>
        </div>
      </div>
    </Link>
  );
}
