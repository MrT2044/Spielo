"use client";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <h1 className="text-xl font-bold text-rose-300">Da ist etwas schiefgelaufen.</h1>
      <p className="text-sm text-zinc-400">Dein Guthaben ist sicher – alle Buchungen passieren auf dem Server.</p>
      <button onClick={reset} className="rounded-xl bg-amber-400 px-4 py-2 font-bold text-black">
        Erneut versuchen
      </button>
    </div>
  );
}
