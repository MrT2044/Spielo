import { describe, expect, it } from "vitest";
import { findBet, PAYOUT, VALID_BETS, type BetType } from "./bets";
import { BetError, evaluateBets, validateBets } from "./evaluate";
import { colorOf, WHEEL_ORDER } from "./wheel";

const LIMITS = { maxTotalCents: 10_000, maxStraightCents: 1_000, minChipCents: 20 };

describe("Kessel", () => {
  it("37 Fächer, jede Zahl genau einmal", () => {
    expect(new Set(WHEEL_ORDER).size).toBe(37);
  });
  it("Farben", () => {
    expect(colorOf(0)).toBe("green");
    expect(colorOf(1)).toBe("red");
    expect(colorOf(2)).toBe("black");
    expect(colorOf(36)).toBe("red");
  });
});

describe("Wettfelder", () => {
  it("Anzahl gültiger Felder je Typ", () => {
    const count = (t: BetType) => [...VALID_BETS.values()].filter((b) => b.type === t).length;
    expect(count("straight")).toBe(37);
    expect(count("split")).toBe(24 + 33 + 3);
    expect(count("street")).toBe(12 + 2);
    expect(count("corner")).toBe(22 + 1);
    expect(count("sixline")).toBe(11);
    expect(count("dozen")).toBe(3);
    expect(count("column")).toBe(3);
  });
  it("ungültige Splits/Ecken werden abgelehnt", () => {
    expect(findBet("split", [3, 4])).toBeNull(); // Reihenwechsel
    expect(findBet("split", [1, 5])).toBeNull();
    expect(findBet("split", [17, 20])).not.toBeNull();
    expect(findBet("corner", [3, 4, 6, 7])).toBeNull();
    expect(findBet("corner", [2, 3, 5, 6])).not.toBeNull();
    expect(findBet("street", [2, 3, 4])).toBeNull();
    expect(findBet("red", [1, 2, 3])).toBeNull();
    expect(findBet("unsinn", [1])).toBeNull();
  });
});

describe("Auszahlung", () => {
  const sample: Record<BetType, number[]> = {
    straight: [17],
    split: [17, 20],
    street: [16, 17, 18],
    corner: [16, 17, 19, 20],
    sixline: [13, 14, 15, 16, 17, 18],
    dozen: Array.from({ length: 12 }, (_, i) => i + 13),
    column: Array.from({ length: 12 }, (_, i) => i * 3 + 2),
    red: [...VALID_BETS.values()].find((b) => b.type === "red")!.numbers,
    black: [...VALID_BETS.values()].find((b) => b.type === "black")!.numbers,
    even: [...VALID_BETS.values()].find((b) => b.type === "even")!.numbers,
    odd: [...VALID_BETS.values()].find((b) => b.type === "odd")!.numbers,
    low: [...VALID_BETS.values()].find((b) => b.type === "low")!.numbers,
    high: [...VALID_BETS.values()].find((b) => b.type === "high")!.numbers,
  };
  for (const [type, numbers] of Object.entries(sample) as [BetType, number[]][]) {
    it(`${type} zahlt ${PAYOUT[type]}:1`, () => {
      const hit = numbers[0];
      const { totalWinCents } = evaluateBets([{ type, numbers, amountCents: 100 }], hit);
      expect(totalWinCents).toBe(100 * (PAYOUT[type] + 1));
    });
  }
  it("Null verliert bei einfachen Chancen", () => {
    for (const t of ["red", "black", "even", "odd", "low", "high"] as BetType[]) {
      expect(evaluateBets([{ type: t, numbers: sample[t], amountCents: 100 }], 0).totalWinCents).toBe(0);
    }
  });
  it("mehrere Wetten werden addiert", () => {
    const { totalWinCents, wins } = evaluateBets(
      [
        { type: "straight", numbers: [17], amountCents: 100 },
        { type: "black", numbers: sample.black, amountCents: 200 },
        { type: "straight", numbers: [5], amountCents: 100 },
      ],
      17,
    );
    expect(wins).toHaveLength(2);
    expect(totalWinCents).toBe(3600 + 400);
  });
});

describe("Limits & Validierung", () => {
  it("Gesamtlimit 100,00 und Plein-Limit 10,00", () => {
    expect(() => validateBets([{ type: "straight", numbers: [1], amountCents: 1_100 }], LIMITS)).toThrow(BetError);
    expect(() =>
      validateBets(
        Array.from({ length: 11 }, (_, i) => ({ type: "straight", numbers: [i], amountCents: 1_000 })),
        LIMITS,
      ),
    ).toThrow(BetError);
    expect(validateBets([{ type: "straight", numbers: [1], amountCents: 1_000 }], LIMITS)).toHaveLength(1);
  });
  it("gleiche Felder werden zusammengefasst (Plein-Limit gilt pro Feld)", () => {
    const bets = [
      { type: "straight", numbers: [7], amountCents: 600 },
      { type: "straight", numbers: [7], amountCents: 500 },
    ];
    expect(() => validateBets(bets, LIMITS)).toThrow(BetError);
  });
  it("ungültige Beträge", () => {
    expect(() => validateBets([{ type: "straight", numbers: [1], amountCents: 15 }], LIMITS)).toThrow(BetError);
    expect(() => validateBets([{ type: "straight", numbers: [1], amountCents: 25 }], LIMITS)).toThrow(BetError);
    expect(() => validateBets([], LIMITS)).toThrow(BetError);
  });
  it("Zahlenreihenfolge egal", () => {
    expect(validateBets([{ type: "corner", numbers: [20, 16, 19, 17], amountCents: 100 }], LIMITS)[0].numbers).toEqual([
      16, 17, 19, 20,
    ]);
  });
});
