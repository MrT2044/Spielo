import { RED_NUMBERS } from "./wheel";

export type BetType =
  | "straight"
  | "split"
  | "street"
  | "corner"
  | "sixline"
  | "dozen"
  | "column"
  | "red"
  | "black"
  | "even"
  | "odd"
  | "low"
  | "high";

/** Auszahlung X:1 */
export const PAYOUT: Record<BetType, number> = {
  straight: 35,
  split: 17,
  street: 11,
  corner: 8,
  sixline: 5,
  dozen: 2,
  column: 2,
  red: 1,
  black: 1,
  even: 1,
  odd: 1,
  low: 1,
  high: 1,
};

export const BET_LABEL: Record<BetType, string> = {
  straight: "Plein",
  split: "Cheval",
  street: "Transversale plein",
  corner: "Carré",
  sixline: "Transversale simple",
  dozen: "Dutzend",
  column: "Kolonne",
  red: "Rot",
  black: "Schwarz",
  even: "Gerade",
  odd: "Ungerade",
  low: "1–18",
  high: "19–36",
};

export type BetField = { type: BetType; numbers: number[] };

export function betKey(type: BetType, numbers: readonly number[]) {
  return `${type}:${[...numbers].sort((a, b) => a - b).join(",")}`;
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Erzeugt ALLE gültigen Wettfelder. Der Server prüft Wetten ausschließlich dagegen. */
function generate(): Map<string, BetField> {
  const fields: BetField[] = [];
  const add = (type: BetType, numbers: number[]) => fields.push({ type, numbers: [...numbers].sort((a, b) => a - b) });

  for (let n = 0; n <= 36; n++) add("straight", [n]);
  // Tisch: Zahl n liegt in Kolonne (n-1)%3, Reihe floor((n-1)/3)
  for (let n = 1; n <= 36; n++) {
    if (n % 3 !== 0) add("split", [n, n + 1]); // nebeneinander in einer Reihe
    if (n <= 33) add("split", [n, n + 3]); // übereinander
  }
  add("split", [0, 1]);
  add("split", [0, 2]);
  add("split", [0, 3]);
  for (let n = 1; n <= 34; n += 3) add("street", [n, n + 1, n + 2]);
  add("street", [0, 1, 2]); // Trio
  add("street", [0, 2, 3]);
  for (let n = 1; n <= 32; n++) if (n % 3 !== 0) add("corner", [n, n + 1, n + 3, n + 4]);
  add("corner", [0, 1, 2, 3]); // erste Vier
  for (let n = 1; n <= 31; n += 3) add("sixline", range(n, n + 5));
  for (let d = 0; d < 3; d++) add("dozen", range(d * 12 + 1, d * 12 + 12));
  for (let c = 1; c <= 3; c++) add("column", range(0, 11).map((r) => r * 3 + c));
  const all = range(1, 36);
  add("red", all.filter((n) => RED_NUMBERS.has(n)));
  add("black", all.filter((n) => !RED_NUMBERS.has(n)));
  add("even", all.filter((n) => n % 2 === 0));
  add("odd", all.filter((n) => n % 2 === 1));
  add("low", range(1, 18));
  add("high", range(19, 36));

  return new Map(fields.map((f) => [betKey(f.type, f.numbers), f]));
}

export const VALID_BETS = generate();

export function findBet(type: string, numbers: readonly number[]): BetField | null {
  return VALID_BETS.get(betKey(type as BetType, numbers)) ?? null;
}
