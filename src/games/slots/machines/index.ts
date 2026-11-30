import type { MachineConfig, SlotSlug } from "../types";
import { book } from "./book";
import { classic } from "./classic";
import { multiwild } from "./multiwild";

export const MACHINES: Record<SlotSlug, MachineConfig> = { classic, book, multiwild };

export function getMachine(slug: string): MachineConfig | null {
  return (MACHINES as Record<string, MachineConfig | undefined>)[slug] ?? null;
}
