/**
 * RTP-Simulation:  npm run sim -- [slug] [--spins 5000000] [--seed 42]
 * Gibt RTP gesamt + Anteile, Trefferquote, Freispielquote, max. Gewinn, Standardabweichung aus.
 */
import { seededRng } from "../src/lib/rng";
import { spinMachine } from "../src/games/slots/spin";
import { MACHINES } from "../src/games/slots/machines";
import type { MachineConfig } from "../src/games/slots/types";

function arg(name: string, def: number) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? Number(process.argv[i + 1]) : def;
}

export function simulate(cfg: MachineConfig, spins: number, seed: number) {
  const rng = seededRng(seed);
  const stake = cfg.lines * 20; // Linieneinsatz 20 Cent → ganzzahlige Ergebnisse
  let total = 0, lines = 0, scatter = 0, fs = 0, expanding = 0, hits = 0, triggers = 0, fsCount = 0;
  let max = 0, sumSq = 0;
  for (let i = 0; i < spins; i++) {
    const r = spinMachine(cfg, stake, rng);
    const x = r.totalWinCents / stake;
    total += x;
    sumSq += x * x;
    if (r.totalWinCents > 0) hits++;
    if (x > max) max = x;
    lines += r.base.lineWins.reduce((a, w) => a + w.winCents, 0) / stake;
    scatter += (r.base.scatterWin?.winCents ?? 0) / stake;
    if (r.freeSpins) {
      triggers++;
      fsCount += r.freeSpins.awarded;
      fs += r.freeSpins.totalCents / stake;
      expanding += r.freeSpins.spins.reduce((a, s) => a + (s.expanding?.winCents ?? 0), 0) / stake;
    }
  }
  const mean = total / spins;
  return {
    rtp: mean,
    lines: lines / spins,
    scatter: scatter / spins,
    freeSpins: fs / spins,
    expanding: expanding / spins,
    hitRate: hits / spins,
    triggerEvery: triggers ? spins / triggers : Infinity,
    avgFreeSpins: triggers ? fsCount / triggers : 0,
    maxX: max,
    stdDev: Math.sqrt(sumSq / spins - mean * mean),
  };
}

function pct(x: number) {
  return `${(x * 100).toFixed(2)} %`;
}

function main() {
  const only = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : null;
  const spins = arg("spins", 5_000_000);
  const seed = arg("seed", 42);
  for (const cfg of Object.values(MACHINES)) {
    if (!cfg || (only && cfg.slug !== only)) continue;
    const t0 = Date.now();
    const r = simulate(cfg, spins, seed);
    console.log(`\n=== ${cfg.displayName} (${cfg.slug}) – ${spins.toLocaleString("de-DE")} Spins ===`);
    console.log(`RTP gesamt:        ${pct(r.rtp)}`);
    console.log(`  Linien (Basis):  ${pct(r.lines)}`);
    console.log(`  Scatter (Basis): ${pct(r.scatter)}`);
    if (r.freeSpins) console.log(`  Freispiele:      ${pct(r.freeSpins)} (davon Expanding ${pct(r.expanding)})`);
    console.log(`Trefferquote:      ${pct(r.hitRate)}`);
    if (Number.isFinite(r.triggerEvery))
      console.log(`Freispiele:        alle ${r.triggerEvery.toFixed(0)} Spins, Ø ${r.avgFreeSpins.toFixed(1)} Freispiele`);
    console.log(`Größter Gewinn:    ${r.maxX.toFixed(1)}× Einsatz`);
    console.log(`Standardabw.:      ${r.stdDev.toFixed(2)}× Einsatz   (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  }
}

if (process.argv[1]?.includes("simulate-rtp")) main();
