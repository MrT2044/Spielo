import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md space-y-4 py-24 text-center">
      <h1 className="neon-text text-5xl font-black text-amber-400">404</h1>
      <p className="text-zinc-400">Diese Seite gibt es nicht.</p>
      <Link href="/lobby" className="inline-block rounded-xl bg-amber-400 px-4 py-2 font-bold text-black">
        Zur Lobby
      </Link>
    </main>
  );
}
