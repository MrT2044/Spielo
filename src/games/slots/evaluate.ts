import { PAYLINES } from "./paylines";
import type { ExpandingWin, Grid, LineWin, MachineConfig, PayCount, Pos, ScatterWin, SymbolId } from "./types";

/**
 * Linien-Auswertung von links nach rechts ab Walze 1. Pro Linie zählt nur der höchste Gewinn.
 * `reelMultipliers[r]` gilt für Wild-Positionen auf Walze r (Multi-Wild), Produkt über die Gewinnstrecke.
 */
export function evaluateLines(
  cfg: MachineConfig,
  grid: Grid,
  lineBetCents: number,
  reelMultipliers?: (number | undefined)[],
): LineWin[] {
  const wild = cfg.wild?.symbol;
  const scatterOnly = cfg.scatter && cfg.scatter.symbol !== wild ? cfg.scatter.symbol : undefined;
  const wins: LineWin[] = [];

  for (let li = 0; li < cfg.lines; li++) {
    const pattern = PAYLINES[li];
    const syms = pattern.map((row, reel) => grid[reel][row]);
    let best: LineWin | null = null;

    // Kandidaten: jedes Nicht-Wild-Symbol, das die Linie (ggf. nach führenden Wilds) eröffnen kann.
    const candidates = new Set<SymbolId>();
    for (const s of syms) {
      if (s !== wild) {
        candidates.add(s);
        break;
      }
    }

    for (const sym of candidates) {
      if (sym === scatterOnly) continue;
      let count = 0;
      while (count < 5 && (syms[count] === sym || (wild !== undefined && syms[count] === wild))) count++;
      const pay = cfg.paytable[sym]?.[count as PayCount];
      if (!pay) continue;
      let mult = 1;
      if (reelMultipliers) {
        for (let r = 0; r < count; r++) if (syms[r] === wild && reelMultipliers[r]) mult *= reelMultipliers[r]!;
      }
      const winCents = pay * lineBetCents * mult;
      if (!best || winCents > best.winCents) {
        best = {
          line: li + 1,
          symbol: sym,
          count,
          positions: pattern.slice(0, count).map((row, reel) => [reel, row] as Pos),
          winCents,
          ...(mult > 1 ? { multiplier: mult } : {}),
        };
      }
    }
    if (best) wins.push(best);
  }
  return wins;
}

/** Scatter: zählt sichtbare Scatter-Symbole überall, zahlt × Gesamteinsatz. */
export function evaluateScatter(
  cfg: MachineConfig,
  grid: Grid,
  stakeCents: number,
): { win: ScatterWin | null; count: number } {
  if (!cfg.scatter) return { win: null, count: 0 };
  const sym = cfg.scatter.symbol;
  const positions: Pos[] = [];
  grid.forEach((col, reel) => col.forEach((s, row) => s === sym && positions.push([reel, row])));
  const count = positions.length;
  const pay = cfg.scatter.pays[Math.min(count, 5) as PayCount];
  return { win: pay ? { symbol: sym, count, positions, winCents: pay * stakeCents } : null, count };
}

/** Mindestanzahl Walzen für einen Gewinn des Symbols (Premium ab 2, sonst ab 3). */
export function minPayCount(cfg: MachineConfig, sym: SymbolId) {
  const p = cfg.paytable[sym] ?? {};
  return ([2, 3, 4, 5] as PayCount[]).find((n) => p[n]) ?? 6;
}

/**
 * Buch-Freispiele: Sondersymbol auf genug verschiedenen (nicht notwendig benachbarten) Walzen
 * expandiert und zahlt auf allen Linien: Tabelle × Linieneinsatz × Linienzahl.
 */
export function evaluateExpanding(
  cfg: MachineConfig,
  grid: Grid,
  special: SymbolId,
  lineBetCents: number,
): ExpandingWin | null {
  const reels = grid.map((col, r) => (col.includes(special) ? r : -1)).filter((r) => r >= 0);
  if (reels.length < minPayCount(cfg, special)) return null;
  const pay = cfg.paytable[special]?.[Math.min(reels.length, 5) as PayCount];
  if (!pay) return null;
  return { symbol: special, reels, winCents: pay * lineBetCents * cfg.lines };
}
