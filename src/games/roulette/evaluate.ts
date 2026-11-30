import { betKey, findBet, PAYOUT, type BetType } from "./bets";

export type PlacedBet = { type: BetType; numbers: number[]; amountCents: number };
export type BetLimits = { maxTotalCents: number; maxStraightCents: number; minChipCents: number };

export class BetError extends Error {}

/**
 * Prüft und normalisiert Wetten: nur gültige Felder, Beträge ganzzahlig (Vielfache von 10 Cent, min. kleinster Chip),
 * gleiche Felder zusammengefasst, Limits eingehalten.
 */
export function validateBets(
  raw: { type: string; numbers: number[]; amountCents: number }[],
  limits: BetLimits,
): PlacedBet[] {
  if (raw.length === 0) throw new BetError("Bitte setze mindestens einen Chip.");
  const merged = new Map<string, PlacedBet>();
  for (const b of raw) {
    const field = findBet(b.type, b.numbers);
    if (!field) throw new BetError("Ungültige Wette.");
    if (!Number.isSafeInteger(b.amountCents) || b.amountCents < limits.minChipCents || b.amountCents % 10 !== 0) {
      throw new BetError("Ungültiger Einsatz.");
    }
    const key = betKey(field.type, field.numbers);
    const prev = merged.get(key);
    merged.set(key, { type: field.type, numbers: field.numbers, amountCents: (prev?.amountCents ?? 0) + b.amountCents });
  }
  const bets = [...merged.values()];
  const total = bets.reduce((a, b) => a + b.amountCents, 0);
  if (total > limits.maxTotalCents) throw new BetError("Gesamteinsatz über dem Tischlimit.");
  if (bets.some((b) => b.type === "straight" && b.amountCents > limits.maxStraightCents)) {
    throw new BetError("Einsatz auf eine Zahl über dem Limit.");
  }
  return bets;
}

/** Auszahlung inkl. Einsatz für gewinnende Wetten. Null verliert bei einfachen Chancen automatisch. */
export function evaluateBets(bets: PlacedBet[], number: number) {
  const wins = bets
    .filter((b) => b.numbers.includes(number))
    .map((b) => ({ ...b, winCents: b.amountCents * (PAYOUT[b.type] + 1) }));
  return { wins, totalWinCents: wins.reduce((a, w) => a + w.winCents, 0) };
}
