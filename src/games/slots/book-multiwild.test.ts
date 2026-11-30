import { describe, expect, it } from "vitest";
import { seededRng, type Rng } from "@/lib/rng";
import { book } from "./machines/book";
import { multiwild } from "./machines/multiwild";
import { evaluateExpanding, evaluateLines } from "./evaluate";
import { evaluateGrid, spinMachine } from "./spin";
import { simulateRtp } from "./test-utils";
import type { Grid, MachineConfig } from "./types";

function g(rows: string[][]): Grid {
  return [0, 1, 2, 3, 4].map((r) => [rows[0][r], rows[1][r], rows[2][r]]);
}
const fixed = (v: number): Rng => ({ int: () => v, float: () => 0 });

describe("Buch-Slot", () => {
  it("Codex ersetzt als Wild", () => {
    const grid = g([
      ["ten", "jack", "queen", "king", "ten"],
      ["ace", "codex", "ace", "jack", "queen"],
      ["king", "queen", "ten", "jack", "king"],
    ]);
    const wins = evaluateLines(book, grid, 10).filter((w) => w.line === 1);
    expect(wins[0]).toMatchObject({ symbol: "ace", count: 3, winCents: 5 * 10 });
  });

  it("Linie nur aus Codex zahlt nicht als Linie (nur Scatter)", () => {
    const grid = g([
      ["ten", "jack", "queen", "king", "ten"],
      ["codex", "codex", "codex", "codex", "codex"],
      ["king", "queen", "ten", "jack", "king"],
    ]);
    const res = evaluateGrid(book, grid, 100, seededRng(1));
    expect(res.lineWins.find((w) => w.line === 1)).toBeUndefined();
    expect(res.scatterWin?.winCents).toBe(200 * 100);
  });

  it("Expanding auf nicht benachbarten Walzen (Walze 1, 3, 5)", () => {
    const grid = g([
      ["mask", "jack", "queen", "king", "ten"],
      ["ace", "king", "mask", "jack", "queen"],
      ["king", "queen", "ten", "jack", "mask"],
    ]);
    const exp = evaluateExpanding(book, grid, "mask", 10);
    expect(exp).toEqual({ symbol: "mask", reels: [0, 2, 4], winCents: 30 * 10 * 10 });
  });

  it("Premium-Sondersymbol expandiert schon ab 2 Walzen, Kartenwerte erst ab 3", () => {
    const grid = g([
      ["explorer", "jack", "queen", "king", "ten"],
      ["ace", "king", "queen", "jack", "explorer"],
      ["king", "queen", "ten", "jack", "queen"],
    ]);
    expect(evaluateExpanding(book, grid, "explorer", 10)?.winCents).toBe(10 * 10 * 10);
    const grid2 = g([
      ["ace", "jack", "queen", "king", "ten"],
      ["mask", "king", "queen", "jack", "ace"],
      ["king", "queen", "ten", "jack", "queen"],
    ]);
    expect(evaluateExpanding(book, grid2, "ace", 10)).toBeNull();
  });

  it("3+ Codex lösen 10 Freispiele aus, Retrigger +10, Limit 100", () => {
    // Walzenstreifen, die immer Codex zeigen → jeder Freispiel-Spin retriggert
    const allCodex: MachineConfig = { ...book, reelStrips: book.reelStrips.map(() => ["codex", "ten", "jack"]) };
    const res = spinMachine(allCodex, 100, fixed(0));
    expect(res.freeSpins).not.toBeNull();
    expect(res.freeSpins!.awarded).toBe(100);
    expect(res.freeSpins!.spins).toHaveLength(100);
    expect(res.freeSpins!.spins[0].retrigger).toBe(10);
    expect(res.totalWinCents).toBe(res.base.winCents + res.freeSpins!.totalCents);
  });

  it("Sondersymbol ist nie Codex", () => {
    const rng = seededRng(11);
    const allCodex: MachineConfig = {
      ...book,
      bookFreeSpins: { ...book.bookFreeSpins!, maxTotal: 10 },
      reelStrips: book.reelStrips.map(() => ["codex", "ten", "jack"]),
    };
    for (let i = 0; i < 50; i++) expect(spinMachine(allCodex, 100, rng).freeSpins!.special).not.toBe("codex");
  });

  it("RTP über 200.000 Spins im groben Band", () => {
    const rtp = simulateRtp(book, 200_000, 99);
    expect(rtp).toBeGreaterThan(0.8);
    expect(rtp).toBeLessThan(1.1);
  });
});

describe("Multi-Wild-Slot", () => {
  it("Wild nie auf Walze 1 oder 5", () => {
    expect(multiwild.reelStrips[0]).not.toContain("wild");
    expect(multiwild.reelStrips[4]).not.toContain("wild");
    [1, 2, 3].forEach((r) => expect(multiwild.reelStrips[r]).toContain("wild"));
  });

  it("Wild expandiert auf ganze Walze und ersetzt Symbole", () => {
    const grid = g([
      ["seven", "lemon", "plum", "bar", "orange"],
      ["bell", "wild", "melon", "grape", "cherry"],
      ["cherry", "orange", "lemon", "plum", "bar"],
    ]);
    const res = evaluateGrid(multiwild, grid, 200, fixed(0)); // Multiplikator ×2
    expect(res.finalGrid![1]).toEqual(["wild", "wild", "wild"]);
    expect(res.wildReels).toEqual([{ reel: 1, multiplier: 2 }]);
    expect(res.lineWins).toHaveLength(0); // nur 2 in Folge → kein Gewinn
  });

  it("Multiplikatoren mehrerer Wild-Walzen werden multipliziert", () => {
    const res = evaluateLines(multiwild, g([
      ["plum", "wild", "wild", "bar", "orange"],
      ["seven", "wild", "wild", "seven", "cherry"],
      ["cherry", "wild", "wild", "plum", "bar"],
    ]), 10, [undefined, 3, 5]);
    const line1 = res.find((w) => w.line === 1)!;
    expect(line1).toMatchObject({ symbol: "seven", count: 4, multiplier: 15, winCents: 200 * 10 * 15 });
  });

  it("Multiplikator-Gewichte 60/30/10", () => {
    const rng = seededRng(4);
    const counts: Record<number, number> = { 2: 0, 3: 0, 5: 0 };
    const grid = g([
      ["plum", "wild", "plum", "bar", "orange"],
      ["seven", "lemon", "melon", "seven", "cherry"],
      ["cherry", "orange", "lemon", "plum", "bar"],
    ]);
    for (let i = 0; i < 30_000; i++) counts[evaluateGrid(multiwild, grid, 200, rng).wildReels![0].multiplier]++;
    expect(counts[2] / 30_000).toBeCloseTo(0.6, 1);
    expect(counts[3] / 30_000).toBeCloseTo(0.3, 1);
    expect(counts[5] / 30_000).toBeCloseTo(0.1, 1);
  });

  it("RTP über 200.000 Spins im groben Band", () => {
    const rtp = simulateRtp(multiwild, 200_000, 5);
    expect(rtp).toBeGreaterThan(0.75);
    expect(rtp).toBeLessThan(1.15);
  });
});
