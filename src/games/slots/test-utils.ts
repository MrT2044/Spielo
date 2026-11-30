import { seededRng } from "@/lib/rng";
import { spinMachine } from "./spin";
import type { MachineConfig } from "./types";

/** Schnelle RTP-Schätzung für Regressionstests. */
export function simulateRtp(cfg: MachineConfig, spins: number, seed: number) {
  const rng = seededRng(seed);
  const stake = cfg.lines * 20;
  let win = 0;
  for (let i = 0; i < spins; i++) win += spinMachine(cfg, stake, rng).totalWinCents;
  return win / (spins * stake);
}
