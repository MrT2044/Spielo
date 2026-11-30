import type { Rng } from "@/lib/rng";

export type CardColor = "red" | "black";
export type Card = { rank: string; suit: "hearts" | "diamonds" | "clubs" | "spades"; color: CardColor };

const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const SUITS = ["hearts", "diamonds", "clubs", "spades"] as const;

export function drawCard(rng: Rng): Card {
  const i = rng.int(52);
  const suit = SUITS[Math.floor(i / 13)];
  return { rank: RANKS[i % 13], suit, color: suit === "hearts" || suit === "diamonds" ? "red" : "black" };
}

/** Darf (weiter) verdoppelt werden? Max. `maxDoubles` in Folge und Betrag ≤ `maxAmount`. */
export function canCardGamble(amountCents: number, doubles: number, maxDoubles: number, maxAmount: number) {
  return amountCents > 0 && doubles < maxDoubles && amountCents <= maxAmount;
}

/** Ein Karten-Risiko-Schritt: Treffer (50 %) verdoppelt, sonst 0. */
export function cardStep(amountCents: number, guess: CardColor, rng: Rng) {
  const card = drawCard(rng);
  const won = card.color === guess;
  return { card, won, amountCents: won ? amountCents * 2 : 0 };
}
