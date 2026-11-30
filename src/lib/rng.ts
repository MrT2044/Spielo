export interface Rng {
  /** Ganzzahl in [0, maxExclusive) */
  int(maxExclusive: number): number;
  /** Float in [0, 1) */
  float(): number;
}

/** Deterministischer RNG (mulberry32) – NUR für Tests und Simulation. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { float: next, int: (max) => Math.floor(next() * max) };
}

/** Würfelt anhand von Gewichten (Index des gewählten Eintrags). */
export function weightedIndex(rng: Rng, weights: readonly number[]) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng.int(total);
  for (let i = 0; i < weights.length; i++) {
    if (r < weights[i]) return i;
    r -= weights[i];
  }
  return weights.length - 1;
}
