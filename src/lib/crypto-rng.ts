import "server-only";
import { randomInt } from "node:crypto";
import type { Rng } from "./rng";

/** Kryptografisch sicherer RNG für echte Spiele. */
export const cryptoRng: Rng = {
  int: (max) => randomInt(max),
  float: () => randomInt(2 ** 48) / 2 ** 48,
};
