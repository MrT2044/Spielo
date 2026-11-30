import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function sha256(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

/** Format XXXX-XXXX-XXXX-XXXX (80 Bit Entropie). */
export function generateRecoveryCode() {
  const groups: string[] = [];
  for (let g = 0; g < 4; g++) {
    let s = "";
    for (let i = 0; i < 4; i++) s += ALPHABET[randomInt(ALPHABET.length)];
    groups.push(s);
  }
  return groups.join("-");
}

/** Normalisiert Nutzereingabe (Kleinbuchstaben, ohne Bindestriche, Leerzeichen) auf das Speicherformat. */
export function normalizeRecoveryCode(input: string) {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return raw.match(/.{1,4}/g)?.join("-") ?? "";
}

export function hashRecoveryCode(code: string) {
  return sha256(normalizeRecoveryCode(code));
}

export function recoveryMatches(input: string, storedHash: string) {
  const a = Buffer.from(hashRecoveryCode(input), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
