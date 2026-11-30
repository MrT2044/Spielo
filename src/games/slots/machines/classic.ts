import { buildStrip } from "../strips";
import type { MachineConfig } from "../types";

/**
 * Symbol-Häufigkeiten pro Walze (je 40 Stopps), kalibriert per `npm run sim`.
 * Ergebnis (5 Mio. Spins, Seed 42): RTP 95,62 % (exakt berechnet 95,49 %) – Linien 88,2 %, Scatter 7,4 %,
 * Trefferquote 22,3 %, größter Gewinn 1000×, Standardabweichung 4,0×.
 */
const COUNTS: Record<string, number>[] = [
  { cherry: 6, lemon: 8, orange: 7, plum: 7, grape: 4, melon: 4, seven: 2, star: 2 },
  { cherry: 6, lemon: 7, orange: 8, plum: 7, grape: 4, melon: 4, seven: 2, star: 2 },
  { cherry: 7, lemon: 7, orange: 7, plum: 7, grape: 4, melon: 4, seven: 2, star: 2 },
  { cherry: 7, lemon: 7, orange: 7, plum: 7, grape: 4, melon: 4, seven: 2, star: 2 },
  { cherry: 7, lemon: 7, orange: 7, plum: 7, grape: 4, melon: 4, seven: 2, star: 2 },
];

export const classic: MachineConfig = {
  slug: "classic",
  displayName: "Früchte-Feuer",
  lines: 5,
  symbols: ["cherry", "lemon", "orange", "plum", "grape", "melon", "seven", "star"],
  reelStrips: COUNTS.map((c, i) => buildStrip(c, ["star"], 1000 + i)),
  paytable: {
    seven: { 3: 100, 4: 1000, 5: 5000 },
    melon: { 3: 50, 4: 120, 5: 700 },
    grape: { 3: 50, 4: 120, 5: 700 },
    plum: { 3: 20, 4: 50, 5: 200 },
    orange: { 3: 20, 4: 50, 5: 200 },
    lemon: { 3: 20, 4: 50, 5: 200 },
    cherry: { 2: 5, 3: 20, 4: 50, 5: 200 },
  },
  scatter: { symbol: "star", pays: { 3: 2, 4: 10, 5: 50 } },
};
