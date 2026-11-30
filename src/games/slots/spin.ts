import { weightedIndex, type Rng } from "@/lib/rng";
import { evaluateExpanding, evaluateLines, evaluateScatter } from "./evaluate";
import type { FreeSpinsResult, Grid, MachineConfig, SpinOutcome, SpinResult, SymbolId } from "./types";

/** Zieht pro Walze einen Stopp-Index; sichtbar sind strip[i-1], strip[i], strip[i+1] (zyklisch). */
export function drawStops(cfg: MachineConfig, rng: Rng) {
  return cfg.reelStrips.map((strip) => rng.int(strip.length));
}

export function gridFromStops(cfg: MachineConfig, stops: number[]): Grid {
  return cfg.reelStrips.map((strip, r) => {
    const n = strip.length;
    const i = stops[r];
    return [strip[(i - 1 + n) % n], strip[i], strip[(i + 1) % n]];
  });
}

/** Wertet ein fertiges Grid aus (inkl. Wild-Expansion und Expanding-Symbol). Pur. */
export function evaluateGrid(
  cfg: MachineConfig,
  grid: Grid,
  stakeCents: number,
  rng: Rng,
  opts: { special?: SymbolId } = {},
): Omit<SpinOutcome, "stops"> {
  const lineBet = stakeCents / cfg.lines;
  let finalGrid: Grid | undefined;
  let wildReels: { reel: number; multiplier: number }[] | undefined;
  let reelMultipliers: (number | undefined)[] | undefined;

  const wild = cfg.wild;
  if (wild?.expandMultipliers) {
    wildReels = [];
    reelMultipliers = [];
    finalGrid = grid.map((col, r) => {
      if (!col.includes(wild.symbol)) return col;
      const idx = weightedIndex(rng, wild.expandMultipliers!.map((m) => m.weight));
      const multiplier = wild.expandMultipliers![idx].value;
      wildReels!.push({ reel: r, multiplier });
      reelMultipliers![r] = multiplier;
      return [wild.symbol, wild.symbol, wild.symbol];
    });
    if (wildReels.length === 0) {
      finalGrid = undefined;
      wildReels = undefined;
      reelMultipliers = undefined;
    }
  }

  const evalGrid = finalGrid ?? grid;
  const lineWins = evaluateLines(cfg, evalGrid, lineBet, reelMultipliers);
  const { win: scatterWin, count: scatterCount } = evaluateScatter(cfg, grid, stakeCents);
  const expanding = opts.special ? evaluateExpanding(cfg, grid, opts.special, lineBet) : undefined;

  const winCents =
    lineWins.reduce((a, w) => a + w.winCents, 0) + (scatterWin?.winCents ?? 0) + (expanding?.winCents ?? 0);

  return {
    grid,
    ...(finalGrid ? { finalGrid } : {}),
    lineWins,
    scatterWin,
    scatterCount,
    ...(wildReels ? { wildReels } : {}),
    ...(opts.special ? { expanding: expanding ?? null } : {}),
    winCents,
  };
}

function spinOnce(cfg: MachineConfig, stakeCents: number, rng: Rng, special?: SymbolId): SpinOutcome {
  const stops = drawStops(cfg, rng);
  const grid = gridFromStops(cfg, stops);
  return { stops, ...evaluateGrid(cfg, grid, stakeCents, rng, { special }) };
}

/** Spielt einen kompletten Spin inkl. aller ausgelösten Freispiele. Pur (nur RNG). */
export function spinMachine(cfg: MachineConfig, stakeCents: number, rng: Rng): SpinResult {
  if (!Number.isInteger(stakeCents / cfg.lines)) throw new Error("Einsatz nicht durch Linienzahl teilbar");
  const base = spinOnce(cfg, stakeCents, rng);
  let freeSpins: FreeSpinsResult | null = null;

  const fs = cfg.bookFreeSpins;
  if (fs && base.scatterCount >= fs.minScatter) {
    const pool = cfg.symbols.filter((s) => s !== cfg.scatter?.symbol && s !== cfg.wild?.symbol);
    const special = pool[rng.int(pool.length)];
    let awarded = fs.count;
    let remaining = fs.count;
    const spins: SpinOutcome[] = [];
    while (remaining > 0) {
      const o = spinOnce(cfg, stakeCents, rng, special);
      remaining--;
      if (o.scatterCount >= fs.minScatter && awarded < fs.maxTotal) {
        const add = Math.min(fs.retrigger, fs.maxTotal - awarded);
        o.retrigger = add;
        awarded += add;
        remaining += add;
      }
      spins.push(o);
    }
    freeSpins = { special, awarded, spins, totalCents: spins.reduce((a, s) => a + s.winCents, 0) };
  }

  return {
    stakeCents,
    lineBetCents: stakeCents / cfg.lines,
    base,
    freeSpins,
    totalWinCents: base.winCents + (freeSpins?.totalCents ?? 0),
  };
}
