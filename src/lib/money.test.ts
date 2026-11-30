import { describe, expect, it } from "vitest";
import { formatCredits, parseCredits } from "./money";

describe("formatCredits", () => {
  it("formatiert deutsch", () => {
    expect(formatCredits(12345)).toBe("123,45");
    expect(formatCredits(123456789)).toBe("1.234.567,89");
    expect(formatCredits(0)).toBe("0,00");
    expect(formatCredits(5)).toBe("0,05");
    expect(formatCredits(100000)).toBe("1.000,00");
    expect(formatCredits(-2050)).toBe("-20,50");
  });
  it("lehnt Floats ab", () => {
    expect(() => formatCredits(1.5)).toThrow();
  });
});

describe("parseCredits", () => {
  it("parst Eingaben", () => {
    expect(parseCredits("1.234,56")).toBe(123456);
    expect(parseCredits("12,5")).toBe(1250);
    expect(parseCredits("12")).toBe(1200);
    expect(parseCredits("abc")).toBeNull();
    expect(parseCredits("1,234")).toBeNull();
  });
});
