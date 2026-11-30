/** Cent (Integer) → Anzeige "1.234,56". */
export function formatCredits(cents: number): string {
  if (!Number.isSafeInteger(cents)) throw new Error("Betrag muss ganzzahlig in Cent sein");
  const neg = cents < 0;
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100);
  const rest = abs % 100;
  const grouped = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${neg ? "-" : ""}${grouped},${String(rest).padStart(2, "0")}`;
}

/** Anzeige "1.234,56" / "12,5" / "12" → Cent. Gibt null bei ungültiger Eingabe. */
export function parseCredits(input: string): number | null {
  const s = input.trim().replace(/\./g, "");
  const m = /^(-?)(\d+)(?:,(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const cents = Number(m[2]) * 100 + Number((m[3] ?? "0").padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) return null;
  return m[1] ? -cents : cents;
}
