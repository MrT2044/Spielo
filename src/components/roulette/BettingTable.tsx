"use client";

import { betKey, BET_LABEL, type BetType } from "@/games/roulette/bets";
import { colorOf, RED_NUMBERS } from "@/games/roulette/wheel";
import { Chip } from "./ChipSelector";

export type TableBet = { type: BetType; numbers: number[]; amountCents: number };

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const ALL = range(1, 36);
const OUTSIDE: Record<string, number[]> = {
  low: range(1, 18),
  even: ALL.filter((n) => n % 2 === 0),
  red: ALL.filter((n) => RED_NUMBERS.has(n)),
  black: ALL.filter((n) => !RED_NUMBERS.has(n)),
  odd: ALL.filter((n) => n % 2 === 1),
  high: range(19, 36),
};

type Hit = { type: BetType; numbers: number[]; x: number; y: number; w: number; h: number };

// Zahlenbereich: 3 Spalten × 13 Reihen (Reihe 0 = Null). Koordinaten in "Zellen".
const COLS = 3;
const ROWS = 13;
const num = (r: number, c: number) => r * 3 + c + 1; // r = 0..11, c = 0..2

/** Unsichtbare Hitboxen auf Kanten und Kreuzungen für Cheval, Carré, Transversalen. */
function buildHitboxes(): Hit[] {
  const hb: Hit[] = [];
  const S = 0.34; // Hitbox-Größe in Zellen
  for (let r = 0; r < 12; r++) {
    for (let c = 0; c < 3; c++) {
      const n = num(r, c);
      if (c < 2) hb.push({ type: "split", numbers: [n, n + 1], x: c + 1, y: r + 1.5, w: S, h: 0.55 });
      if (r < 11) hb.push({ type: "split", numbers: [n, n + 3], x: c + 0.5, y: r + 2, w: 0.55, h: S });
      if (c < 2 && r < 11) hb.push({ type: "corner", numbers: [n, n + 1, n + 3, n + 4], x: c + 1, y: r + 2, w: S, h: S });
    }
    hb.push({ type: "street", numbers: [num(r, 0), num(r, 1), num(r, 2)], x: 0, y: r + 1.5, w: S, h: 0.55 });
    if (r < 11) hb.push({ type: "sixline", numbers: range(num(r, 0), num(r, 0) + 5), x: 0, y: r + 2, w: S, h: S });
  }
  for (let c = 0; c < 3; c++) hb.push({ type: "split", numbers: [0, c + 1], x: c + 0.5, y: 1, w: 0.55, h: S });
  hb.push({ type: "street", numbers: [0, 1, 2], x: 1, y: 1, w: S, h: S });
  hb.push({ type: "street", numbers: [0, 2, 3], x: 2, y: 1, w: S, h: S });
  hb.push({ type: "corner", numbers: [0, 1, 2, 3], x: 0, y: 1, w: S, h: S });
  return hb;
}
const HITBOXES = buildHitboxes();

const CELL_BG = { red: "bg-red-700", black: "bg-zinc-900", green: "bg-green-700" };

export function BettingTable({
  bets,
  onBet,
  winning,
  disabled,
}: {
  bets: Map<string, TableBet>;
  onBet: (type: BetType, numbers: number[]) => void;
  winning: number | null;
  disabled: boolean;
}) {
  const amountFor = (type: BetType, numbers: number[]) => bets.get(betKey(type, numbers))?.amountCents ?? 0;
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;

  const cellBtn = (type: BetType, numbers: number[], label: React.ReactNode, cls: string, aria: string) => {
    const amt = amountFor(type, numbers);
    const win = winning !== null && numbers.includes(winning) && amt > 0;
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onBet(type, numbers)}
        aria-label={`${aria}${amt ? `, gesetzt ${amt / 100}` : ""}`}
        className={`relative flex items-center justify-center border border-amber-200/40 text-xs font-bold text-white transition active:brightness-125 disabled:cursor-default sm:text-sm ${cls} ${win ? "z-[1] ring-2 ring-amber-300" : ""}`}
      >
        {label}
        {amt > 0 && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Chip amount={amt} size={22} />
          </span>
        )}
      </button>
    );
  };

  const OUT_ORDER = ["low", "even", "red", "black", "odd", "high"] as const;
  return (
    <div
      className="grid select-none rounded-lg border-4 border-amber-900 bg-[#0b5a2a] p-1 shadow-[inset_0_0_30px_rgba(0,0,0,0.6)]"
      style={{
        gridTemplateColumns: "15% 13% 1fr 1fr 1fr",
        gridTemplateRows: `repeat(${ROWS}, clamp(24px, 6.2vw, 34px)) 2rem`,
      }}
    >
      {/* Null */}
      <div style={{ gridColumn: "3 / 6", gridRow: "1" }} className="flex">
        {cellBtn("straight", [0], "0", `flex-1 ${CELL_BG.green} rounded-t-[40%]`, "0 (Null)")}
      </div>
      {/* einfache Chancen: je 2 Reihen */}
      {OUT_ORDER.map((t, i) => (
        <div key={t} style={{ gridColumn: "1", gridRow: `${2 + i * 2} / span 2` }} className="flex">
          {cellBtn(
            t,
            OUTSIDE[t],
            t === "red" ? (
              <span className="h-4 w-4 rotate-45 bg-red-600 ring-1 ring-white" />
            ) : t === "black" ? (
              <span className="h-4 w-4 rotate-45 bg-black ring-1 ring-white" />
            ) : (
              <span className="-rotate-90 whitespace-nowrap text-[9px] sm:text-xs">{BET_LABEL[t]}</span>
            ),
            "flex-1",
            BET_LABEL[t],
          )}
        </div>
      ))}
      {/* Dutzende: je 4 Reihen */}
      {[0, 1, 2].map((d) => (
        <div key={d} style={{ gridColumn: "2", gridRow: `${2 + d * 4} / span 4` }} className="flex">
          {cellBtn(
            "dozen",
            range(d * 12 + 1, d * 12 + 12),
            <span className="-rotate-90 whitespace-nowrap text-[10px] sm:text-xs">{d * 12 + 1}–{d * 12 + 12}</span>,
            "flex-1",
            `${d * 12 + 1}–${d * 12 + 12} (${d + 1}. Dutzend)`,
          )}
        </div>
      ))}
      {/* Zahlen */}
      {range(0, 11).map((r) =>
        [0, 1, 2].map((c) => {
          const n = num(r, c);
          return (
            <div key={n} style={{ gridColumn: `${3 + c}`, gridRow: `${2 + r}` }} className="flex">
              {cellBtn("straight", [n], n, `flex-1 ${CELL_BG[colorOf(n)]}`, `${n}`)}
            </div>
          );
        }),
      )}
      {/* Kolonnen */}
      {[1, 2, 3].map((c) => (
        <div key={c} style={{ gridColumn: `${2 + c}`, gridRow: `${ROWS + 1}` }} className="flex">
          {cellBtn("column", range(0, 11).map((r) => r * 3 + c), "2:1", "flex-1 rounded-b-md", `2:1 ${c}. Kolonne`)}
        </div>
      ))}
      {/* Hitboxen über dem Zahlenfeld */}
      <div style={{ gridColumn: "3 / 6", gridRow: `1 / ${ROWS + 1}` }} className="pointer-events-none relative">
        {HITBOXES.map((h) => {
          const key = betKey(h.type, h.numbers);
          const amt = bets.get(key)?.amountCents ?? 0;
          const win = winning !== null && amt > 0 && h.numbers.includes(winning);
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => onBet(h.type, h.numbers)}
              aria-label={`${BET_LABEL[h.type]} ${h.numbers.join(", ")}`}
              className={`pointer-events-auto absolute z-[2] flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full hover:bg-amber-200/30 ${win ? "ring-2 ring-amber-300" : ""}`}
              style={{ left: pct(h.x, COLS), top: pct(h.y, ROWS), width: pct(h.w, COLS), height: pct(h.h, ROWS) }}
            >
              {amt > 0 && <Chip amount={amt} size={18} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

