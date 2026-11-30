"use client";

import { useEffect, useState } from "react";
import { useBalance } from "@/hooks/useBalance";

function fmt(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function RescueCountdown({ until, compact = false }: { until: string; compact?: boolean }) {
  const { refresh } = useBalance();
  const target = new Date(until).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const left = target - now;
  useEffect(() => {
    if (left <= 0) void refresh().catch(() => {});
  }, [left <= 0, refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  if (left <= 0) return null;
  return compact ? (
    <span className="text-[10px] text-sky-300">Freispiele in {fmt(left)}</span>
  ) : (
    <span className="font-mono text-sky-300">Neue Freispiele in {fmt(left)}</span>
  );
}
