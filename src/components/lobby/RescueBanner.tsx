"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBalance, type RescueInfo } from "@/hooks/useBalance";
import { api, ApiError } from "@/lib/api-client";
import { RESCUE_SPINS } from "@/lib/config";
import { RescueCountdown } from "@/components/RescueCountdown";

export function RescueBanner({ machines }: { machines: { slug: string; name: string }[] }) {
  const { me, update } = useBalance();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const r = me.rescue;
  const nameOf = (slug: string | null) => machines.find((m) => m.slug === slug)?.name ?? slug;

  async function claim(slug: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ rescue: RescueInfo; balanceCents: number }>("/api/rescue/claim", { slug });
      update({ rescue: res.rescue, balanceCents: res.balanceCents });
      router.push(`/slots/${slug}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Fehler.");
      setBusy(false);
    }
  }

  if (r.spinsLeft > 0) {
    return (
      <div className="rounded-xl border border-sky-600/60 bg-sky-950/60 p-3 text-sm text-sky-100">
        Du hast noch <b>{r.spinsLeft} Rettungs-Freispiele</b> in <b>{nameOf(r.game)}</b>.{" "}
        <Link href={`/slots/${r.game}`} className="font-bold text-sky-300 underline">
          Jetzt spielen
        </Link>
      </div>
    );
  }
  if (r.broke && r.cooldownUntil) {
    return (
      <div className="rounded-xl border border-zinc-700 bg-zinc-900/80 p-3 text-center text-sm text-zinc-300">
        Du bist pleite. <RescueCountdown until={r.cooldownUntil} />
      </div>
    );
  }
  if (!r.canClaim) return null;
  return (
    <div className="animate-pop rounded-xl border-2 border-amber-400 bg-gradient-to-b from-amber-900/70 to-black p-4 shadow-[0_0_24px_rgba(251,191,36,0.3)]">
      <div className="text-center text-xl font-black text-amber-300 neon-text">Du bist pleite – hol dir {RESCUE_SPINS} Freispiele!</div>
      <p className="mb-3 mt-1 text-center text-xs text-zinc-300">Wähle einen Automaten. Danach gibt es 30 Minuten Pause.</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {machines.map((m) => (
          <button
            key={m.slug}
            disabled={busy}
            onClick={() => claim(m.slug)}
            className="rounded-lg bg-amber-400 px-3 py-2.5 font-bold text-black transition hover:brightness-110 disabled:opacity-50"
          >
            {m.name}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-center text-sm text-rose-300">{error}</p>}
    </div>
  );
}
