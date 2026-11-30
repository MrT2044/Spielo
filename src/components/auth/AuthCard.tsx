import type { ReactNode } from "react";
import { APP_NAME } from "@/lib/config";

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <h1 className="neon-text mb-6 text-center text-4xl font-black tracking-widest text-amber-400">
          {APP_NAME.toUpperCase()}
        </h1>
        <div className="rounded-2xl border border-fuchsia-500/30 bg-zinc-950/80 p-6 shadow-[0_0_40px_rgba(168,85,247,0.15)]">
          <h2 className="mb-5 text-xl font-bold text-zinc-100">{title}</h2>
          {children}
        </div>
      </div>
    </main>
  );
}
