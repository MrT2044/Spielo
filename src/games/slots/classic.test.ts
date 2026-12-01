import { describe, expect, it } from "vitest";
import { seededRng } from "@/lib/rng";
import { classic } from "./machines/classic";
import { evaluateGrid, gridFromStops, spinMachine } from "./spin";
import { simulateRtp } from "./test-utils";
import type { Grid } from "./types";

const rng = seededRng(1);
// Hilfs-Grid: Reihen-Notation (oben, Mitte, unten) → [Walze][Reihe]
function g(rows: string[][]): Grid {
  return [0, 1, 2, 3, 4].map((r) => [rows[0][r], rows[1][r], rows[2][r]]);
}
const F = "lemon";
const O = "orange";

describe("Klassiker – Auswertung", () => {
  it("Kirsche 2× zahlt auf Linie 1", () => {
    const grid = g([
      [F, O, F, O, F],
      ["cherry", "cherry", "plum", "grape", "melon"],
      [O, F, O, F, O],
    ]);
    const res = evaluateGrid(classic, grid, 200, rng); // Linieneinsatz 20 (10 Linien)
    const w = res.lineWins.find((l) => l.line === 1)!;
    expect(w).toMatchObject({ symbol: "cherry", count: 2, winCents: 5 * 20 });
  });

  it("Zitrone 2× zahlt nicht", () => {
    const grid = g([
      [O, "plum", O, "plum", O],
      [F, F, "plum", "grape", "melon"],
      ["plum", O, "plum", O, "plum"],
    ]);
    expect(evaluateGrid(classic, grid, 200, rng).lineWins.find((l) => l.line === 1)).toBeUndefined();
  });

  it("nur der höchste Gewinn pro Linie (4× statt 2×/3×)", () => {
    const grid = g([
      [F, O, F, O, F],
      ["seven", "seven", "seven", "seven", "plum"],
      [O, F, O, F, O],
    ]);
    const wins = evaluateGrid(classic, grid, 200, rng).lineWins.filter((l) => l.line === 1);
    expect(wins).toHaveLength(1);
    expect(wins[0]).toMatchObject({ count: 4, winCents: 1000 * 20 });
  });

  it("Stern zahlt überall als Scatter × Gesamteinsatz", () => {
    const grid = g([
      ["star", O, F, O, F],
      [F, "plum", "star", "grape", "melon"],
      [O, F, O, F, "star"],
    ]);
    const res = evaluateGrid(classic, grid, 200, rng);
    expect(res.scatterCount).toBe(3);
    expect(res.scatterWin?.winCents).toBe(2 * 200);
    expect(res.lineWins).toHaveLength(0);
  });

  it("Liniengewinne werden addiert (Linie 1 + Linie 2)", () => {
    const grid = g([
      ["plum", "plum", "plum", O, F],
      [F, F, F, "grape", "melon"],
      [O, O, "cherry", F, O],
    ]);
    const res = evaluateGrid(classic, grid, 200, rng);
    expect(res.winCents).toBe(20 * 20 + 20 * 20);
  });

  it("Linie 9 (unten, unten, Mitte, oben, oben) zahlt – Beispiel aus dem Spiel", () => {
    const grid = g([
      ["grape", "seven", "grape", "orange", "seven"],
      ["lemon", "seven", "orange", "seven", "plum"],
      ["orange", "orange", "grape", "melon", "lemon"],
    ]);
    const w = evaluateGrid(classic, grid, 200, rng).lineWins.find((l) => l.line === 9)!;
    expect(w).toMatchObject({ symbol: "orange", count: 4, winCents: 50 * 20 });
  });

  it("Grid aus Stopps ist zyklisch", () => {
    const grid = gridFromStops(classic, [0, 0, 0, 0, 0]);
    const s = classic.reelStrips[0];
    expect(grid[0]).toEqual([s[s.length - 1], s[0], s[1]]);
  });

  it("Spin ist deterministisch mit gleichem Seed", () => {
    expect(spinMachine(classic, 100, seededRng(7))).toEqual(spinMachine(classic, 100, seededRng(7)));
  });
});

describe("Klassiker – RTP-Regression", () => {
  it("RTP über 200.000 Spins liegt im groben Band 85–105 %", () => {
    const rtp = simulateRtp(classic, 200_000, 123);
    expect(rtp).toBeGreaterThan(0.85);
    expect(rtp).toBeLessThan(1.05);
  });
});
