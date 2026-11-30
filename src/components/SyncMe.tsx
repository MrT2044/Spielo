"use client";

import { useEffect } from "react";
import { useBalance, type MeData } from "@/hooks/useBalance";

/** Übernimmt serverseitig frisch geladene Kontodaten in den Client-State. */
export function SyncMe({ me }: { me: MeData }) {
  const { update } = useBalance();
  useEffect(() => update(me), [me, update]);
  return null;
}
