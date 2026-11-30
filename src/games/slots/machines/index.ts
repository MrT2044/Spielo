import type { MachineConfig, SlotSlug } from "../types";
import { classic } from "./classic";

export const MACHINES: Partial<Record<SlotSlug, MachineConfig>> = { classic };

export function getMachine(slug: string): MachineConfig | null {
  return (MACHINES as Record<string, MachineConfig | undefined>)[slug] ?? null;
}
