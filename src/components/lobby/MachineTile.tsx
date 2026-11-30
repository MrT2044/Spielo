import Link from "next/link";
import type { CabinetTheme } from "@/components/cabinet/Cabinet";
import { SymbolIcon } from "@/components/symbols";

export function MachineTile({
  href,
  title,
  theme,
  symbols,
  lines,
  badges,
}: {
  href: string;
  title: string;
  theme: CabinetTheme;
  symbols: string[];
  lines?: number;
  badges: string[];
}) {
  return (
    <Link
      href={href}
      className="group block rounded-2xl p-[2px] transition hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      style={{ background: `linear-gradient(160deg, ${theme.glow}, ${theme.accent})`, boxShadow: `0 0 18px ${theme.glow}55` }}
    >
      <div className="rounded-[14px] bg-gradient-to-b from-zinc-900 to-black p-3">
        <div
          className="mb-2 text-center text-xl font-black uppercase italic tracking-wider"
          style={{ color: theme.logo, textShadow: `0 0 8px ${theme.glow}` }}
        >
          {title}
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-800 p-1">
          {symbols.slice(0, 3).map((s) => (
            <div key={s} className="aspect-square rounded bg-gradient-to-b from-zinc-300 via-white to-zinc-300 p-1">
              <SymbolIcon id={s} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {lines && <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300">{lines} Linien</span>}
          {badges.map((b) => (
            <span key={b} className="rounded px-1.5 py-0.5 text-[10px] font-bold text-black" style={{ background: theme.accent }}>
              {b}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
