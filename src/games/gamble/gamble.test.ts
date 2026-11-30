import { describe, expect, it } from "vitest";
import { seededRng } from "@/lib/rng";
import { CARD_GAMBLE_MAX_AMOUNT_CENTS, CARD_GAMBLE_MAX_DOUBLES, LADDER_STEPS_CENTS } from "@/lib/config";
import { canCardGamble, cardStep, drawCard } from "./cards";
import { ladderEntry, ladderProbability, ladderStep } from "./ladder";

const S = LADDER_STEPS_CENTS;

describe("Risikoleiter", () => {
  it("Einstieg auf höchster Stufe ≤ Gewinn mit Restauszahlung", () => {
    expect(ladderEntry(250, S)).toEqual({ index: 4, stepCents: 240, remainderCents: 10 });
    expect(ladderEntry(15, S)).toEqual({ index: 0, stepCents: 15, remainderCents: 0 });
    expect(ladderEntry(20, S)).toEqual({ index: 0, stepCents: 15, remainderCents: 5 });
    expect(ladderEntry(1399, S)).toEqual({ index: 7, stepCents: 1200, remainderCents: 199 });
  });
  it("kein Einstieg unter 15 oder ab oberster Stufe", () => {
    expect(ladderEntry(14, S)).toBeNull();
    expect(ladderEntry(14000, S)).toBeNull();
  });
  it("Wahrscheinlichkeit = aktuelle / nächste Stufe (EV-neutral)", () => {
    expect(ladderProbability(0, S)).toBe(0.5);
    expect(ladderProbability(4, S)).toBeCloseTo(240 / 400);
    const rng = seededRng(5);
    const n = 200_000;
    let wins = 0;
    for (let i = 0; i < n; i++) if (ladderStep(4, S, rng).won) wins++;
    expect(wins / n).toBeCloseTo(240 / 400, 2);
  });
  it("Schritt zur obersten Stufe meldet top", () => {
    const always = { int: () => 0, float: () => 0 };
    expect(ladderStep(S.length - 2, S, always)).toMatchObject({ won: true, top: true, amountCents: 14000 });
    expect(() => ladderStep(S.length - 1, S, always)).toThrow();
  });
  it("Fehlschlag → 0", () => {
    const never = { int: (m: number) => m - 1, float: () => 0.99 };
    expect(ladderStep(0, S, never)).toMatchObject({ won: false, amountCents: 0 });
  });
});

describe("Karten-Risiko", () => {
  it("Limits: max. 5 Verdopplungen und max. 500,00", () => {
    expect(canCardGamble(100, 0, CARD_GAMBLE_MAX_DOUBLES, CARD_GAMBLE_MAX_AMOUNT_CENTS)).toBe(true);
    expect(canCardGamble(100, 5, CARD_GAMBLE_MAX_DOUBLES, CARD_GAMBLE_MAX_AMOUNT_CENTS)).toBe(false);
    expect(canCardGamble(50_000, 0, CARD_GAMBLE_MAX_DOUBLES, CARD_GAMBLE_MAX_AMOUNT_CENTS)).toBe(true);
    expect(canCardGamble(50_001, 0, CARD_GAMBLE_MAX_DOUBLES, CARD_GAMBLE_MAX_AMOUNT_CENTS)).toBe(false);
  });
  it("Treffer verdoppelt, Fehlschlag → 0, ca. 50 %", () => {
    const rng = seededRng(9);
    let wins = 0;
    for (let i = 0; i < 100_000; i++) {
      const r = cardStep(100, "red", rng);
      expect(r.amountCents).toBe(r.won ? 200 : 0);
      expect(r.won).toBe(r.card.color === "red");
      if (r.won) wins++;
    }
    expect(wins / 100_000).toBeCloseTo(0.5, 2);
  });
  it("Kartenfarbe passt zur Farbe", () => {
    const rng = seededRng(3);
    for (let i = 0; i < 100; i++) {
      const c = drawCard(rng);
      expect(c.color).toBe(c.suit === "hearts" || c.suit === "diamonds" ? "red" : "black");
    }
  });
});
