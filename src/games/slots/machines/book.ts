import { buildStrip } from "../strips";
import type { MachineConfig } from "../types";

/**
 * Symbol-Häufigkeiten pro Walze (je 36 Stopps), kalibriert per `npm run sim`.
 * Ergebnis (5 Mio. Spins): RTP 96,03 % (Seed 42) / 95,82 % (Seed 1) – Linien 68,8 %, Scatter 1,5 %,
 * Freispiele 25,7 % (davon Expanding 22,0 %), Trefferquote 36,6 %, Freispiele alle ~198 Spins (Ø 10,5),
 * größter Gewinn 2020×, Standardabweichung 7,2×.
 */
const COUNTS: Record<string, number>[] = [
  { codex: 1, explorer: 1, jaguar: 2, calendar: 3, mask: 3, ace: 4, king: 4, queen: 5, jack: 6, ten: 7 },
  { codex: 1, explorer: 1, jaguar: 2, calendar: 3, mask: 3, ace: 4, king: 4, queen: 5, jack: 6, ten: 7 },
  { codex: 1, explorer: 1, jaguar: 2, calendar: 3, mask: 3, ace: 4, king: 4, queen: 5, jack: 6, ten: 7 },
  { codex: 1, explorer: 1, jaguar: 2, calendar: 3, mask: 3, ace: 4, king: 4, queen: 5, jack: 6, ten: 7 },
  { codex: 1, explorer: 1, jaguar: 2, calendar: 3, mask: 3, ace: 4, king: 5, queen: 5, jack: 6, ten: 6 },
];

export const book: MachineConfig = {
  slug: "book",
  displayName: "Codex des Jaguars",
  lines: 10,
  symbols: ["ten", "jack", "queen", "king", "ace", "mask", "calendar", "jaguar", "explorer", "codex"],
  reelStrips: COUNTS.map((c, i) => buildStrip(c, ["codex"], 2000 + i)),
  paytable: {
    explorer: { 2: 10, 3: 100, 4: 1000, 5: 5000 },
    jaguar: { 2: 5, 3: 40, 4: 400, 5: 2000 },
    calendar: { 2: 5, 3: 30, 4: 100, 5: 750 },
    mask: { 2: 5, 3: 30, 4: 100, 5: 750 },
    ace: { 3: 5, 4: 40, 5: 150 },
    king: { 3: 5, 4: 40, 5: 150 },
    queen: { 3: 5, 4: 25, 5: 100 },
    jack: { 3: 5, 4: 25, 5: 100 },
    ten: { 3: 5, 4: 25, 5: 100 },
  },
  scatter: { symbol: "codex", pays: { 3: 2, 4: 20, 5: 200 } },
  wild: { symbol: "codex" },
  bookFreeSpins: { count: 10, retrigger: 10, maxTotal: 100, minScatter: 3 },
};
