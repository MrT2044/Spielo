"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { api } from "@/lib/api-client";

export type PendingInfo = {
  roundId: number;
  game: string;
  amountCents: number;
  mode: "cards" | "ladder" | null;
  ladderIndex: number | null;
  cardDoubles: number;
  cardHistory: { color: "red" | "black"; rank: string; suit: string }[];
} | null;

export type RescueInfo = {
  spinsLeft: number;
  game: string | null;
  cooldownUntil: string | null;
  broke: boolean;
  canClaim: boolean;
};

export type MeData = {
  username: string;
  role: "player" | "admin";
  balanceCents: number;
  pending: PendingInfo;
  rescue: RescueInfo;
};

type Ctx = {
  me: MeData;
  /** Nach jeder Spielaktion mit den Werten aus der Server-Antwort aufrufen. */
  update: (patch: Partial<MeData>) => void;
  refresh: () => Promise<void>;
};

const BalanceContext = createContext<Ctx | null>(null);

export function BalanceProvider({ initial, children }: { initial: MeData; children: ReactNode }) {
  const [me, setMe] = useState(initial);
  const update = useCallback((patch: Partial<MeData>) => setMe((m) => ({ ...m, ...patch })), []);
  const refresh = useCallback(async () => {
    const data = await api<MeData>("/api/me");
    setMe(data);
  }, []);
  return <BalanceContext.Provider value={{ me, update, refresh }}>{children}</BalanceContext.Provider>;
}

export function useBalance() {
  const ctx = useContext(BalanceContext);
  if (!ctx) throw new Error("useBalance außerhalb von BalanceProvider");
  return ctx;
}
