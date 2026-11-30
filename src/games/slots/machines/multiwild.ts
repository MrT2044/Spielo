import { buildStrip } from "../strips";
import type { MachineConfig } from "../types";

const OUTER = { cherry: 9, lemon: 9, orange: 8, plum: 8, melon: 6, grape: 6, bar: 4, bell: 3, seven: 2 };
const INNER = { cherry: 10, lemon: 11, orange: 9, plum: 9, melon: 6, grape: 6, bar: 4, bell: 3, seven: 2 };
const INNER2 = { ...INNER, cherry: 11 };

/**
 * Symbol-Häufigkeiten pro Walze, kalibriert per `npm run sim`. Wild nur auf Walze 2–4 (1× pro Streifen).
 * Ergebnis (5 Mio. Spins): RTP 95,51 % (Seed 42) / 95,88 % (Seed 1), Trefferquote 30,4 %,
 * größter Gewinn 9250×, Standardabweichung 15,0× (hohe Volatilität durch Multiplikator-Produkte).
 */
const COUNTS: Record<string, number>[] = [
  { ...OUTER },
  { ...INNER2, wild: 1 },
  { ...INNER, wild: 1 },
  { ...INNER2, wild: 1 },
  { ...OUTER },
];

export const multiwild: MachineConfig = {
  slug: "multiwild",
  displayName: "Glücks-Wilds",
  lines: 20,
  symbols: ["cherry", "lemon", "orange", "plum", "melon", "grape", "bar", "bell", "seven", "wild"],
  reelStrips: COUNTS.map((c, i) => buildStrip(c, ["wild"], 3000 + i)),
  paytable: {
    seven: { 3: 50, 4: 200, 5: 1000 },
    bell: { 3: 20, 4: 80, 5: 400 },
    bar: { 3: 15, 4: 50, 5: 250 },
    melon: { 3: 10, 4: 30, 5: 150 },
    grape: { 3: 10, 4: 30, 5: 150 },
    plum: { 3: 5, 4: 20, 5: 100 },
    orange: { 3: 5, 4: 20, 5: 100 },
    cherry: { 3: 4, 4: 15, 5: 75 },
    lemon: { 3: 4, 4: 15, 5: 75 },
  },
  wild: {
    symbol: "wild",
    expandMultipliers: [
      { value: 2, weight: 60 },
      { value: 3, weight: 30 },
      { value: 5, weight: 10 },
    ],
  },
};
