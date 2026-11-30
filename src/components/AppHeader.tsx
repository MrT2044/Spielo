"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSettings } from "@/hooks/useSettings";
import { useBalance } from "@/hooks/useBalance";
import { api } from "@/lib/api-client";
import { APP_NAME } from "@/lib/config";
import { LedDigits } from "@/components/cabinet/LedDisplay";
import { formatCredits } from "@/lib/money";
import { SoundToggle } from "@/components/SoundToggle";
import { RescueCountdown } from "@/components/RescueCountdown";

const NAV = [
  { href: "/lobby", label: "Lobby" },
  { href: "/leaderboard", label: "Rangliste" },
  { href: "/profil", label: "Profil" },
];

export function AppHeader() {
  const { me } = useBalance();
  const pathname = usePathname();
  const router = useRouter();
  const { reduceMotion } = useSettings();
  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reduceMotion);
  }, [reduceMotion]);

  async function logout() {
    try {
      await api("/api/auth/logout", {});
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const nav = me.role === "admin" ? [...NAV, { href: "/admin", label: "Admin" }] : NAV;

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-black/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-3 py-2">
        <Link href="/lobby" className="neon-text text-lg font-black tracking-widest text-amber-400">
          {APP_NAME.toUpperCase()}
        </Link>
        <nav className="hidden gap-1 sm:flex" aria-label="Hauptnavigation">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`rounded-md px-2 py-1 text-sm ${pathname.startsWith(n.href) ? "bg-white/10 text-white" : "text-zinc-400 hover:text-white"}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex flex-col items-end leading-tight">
            <span className="max-w-24 truncate text-[11px] text-zinc-400">{me.username}</span>
            <span aria-label={`Guthaben ${formatCredits(me.balanceCents)} Credits`}>
              <LedDigits text={formatCredits(me.balanceCents)} color="amber" className="text-base" />
            </span>
            {me.rescue.broke && me.rescue.cooldownUntil && <RescueCountdown until={me.rescue.cooldownUntil} compact />}
          </div>
          <SoundToggle />
          <button
            onClick={logout}
            className="rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            Abmelden
          </button>
        </div>
      </div>
      <nav className="flex justify-around border-t border-white/5 sm:hidden" aria-label="Hauptnavigation mobil">
        {nav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`flex-1 py-2 text-center text-xs ${pathname.startsWith(n.href) ? "text-amber-300" : "text-zinc-400"}`}
          >
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
