"use client";

import { useRef, useState } from "react";
import { Cabinet, THEMES } from "@/components/cabinet/Cabinet";
import { LedDisplay } from "@/components/cabinet/LedDisplay";
import { MachineButton } from "@/components/cabinet/MachineButton";
import { useBalance, type PendingInfo, type RescueInfo } from "@/hooks/useBalance";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useSettings } from "@/hooks/useSettings";
import { playSound, startLoop } from "@/hooks/useSound";
import { api, ApiError } from "@/lib/api-client";
import { BIG_WIN_MULTIPLIER, ROULETTE_MAX_PLEIN_CENTS, ROULETTE_MAX_TOTAL_BET_CENTS } from "@/lib/config";
import { formatCredits } from "@/lib/money";
import { betKey, type BetType } from "@/games/roulette/bets";
import { colorOf } from "@/games/roulette/wheel";
import { BigWinOverlay } from "@/components/slots/BigWinOverlay";
import { BettingTable, type TableBet } from "./BettingTable";
import { ChipSelector } from "./ChipSelector";
import { NumberHistory } from "./NumberHistory";
import { Wheel, type WheelHandle } from "./Wheel";

type SpinResponse = {
  number: number;
  totalBetCents: number;
  totalWinCents: number;
  balanceCents: number;
  pending: PendingInfo;
  rescue: RescueInfo;
};

const COLOR_NAME = { red: "Rot", black: "Schwarz", green: "Grün" };

export function RouletteGame({ initialHistory }: { initialHistory: number[] }) {
  const { me, update } = useBalance();
  const settings = useSettings();
  const reduced = useReducedMotion();
  const wheel = useRef<WheelHandle>(null);
  const wheelBox = useRef<HTMLDivElement>(null);
  const [chip, setChip] = useState(100);
  const [bets, setBets] = useState<Map<string, TableBet>>(new Map());
  const [undo, setUndo] = useState<Map<string, TableBet>[]>([]);
  const [lastBets, setLastBets] = useState<Map<string, TableBet> | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [history, setHistory] = useState(initialHistory);
  const [result, setResult] = useState<{ number: number; win: number; bet: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bigWin, setBigWin] = useState<{ cents: number; stake: number } | null>(null);

  const total = [...bets.values()].reduce((a, b) => a + b.amountCents, 0);
  const available = me.balanceCents + (me.pending?.amountCents ?? 0);

  function commit(next: Map<string, TableBet>) {
    const t = [...next.values()].reduce((a, b) => a + b.amountCents, 0);
    if (t > ROULETTE_MAX_TOTAL_BET_CENTS) return setError(`Tischlimit: max. ${formatCredits(ROULETTE_MAX_TOTAL_BET_CENTS)} pro Runde.`);
    if ([...next.values()].some((b) => b.type === "straight" && b.amountCents > ROULETTE_MAX_PLEIN_CENTS)) {
      return setError(`Max. ${formatCredits(ROULETTE_MAX_PLEIN_CENTS)} auf eine Zahl.`);
    }
    if (t > available) return setError("Nicht genug Guthaben.");
    setError(null);
    setUndo((u) => (result ? [] : [...u.slice(-30), bets]));
    setBets(next);
  }

  function place(type: BetType, numbers: number[]) {
    if (spinning) return;
    // Nach einer Runde beginnt der nächste Chip einen neuen Tisch
    const base = result ? new Map<string, TableBet>() : bets;
    setResult(null);
    const key = betKey(type, numbers);
    const next = new Map(base);
    const prev = next.get(key);
    next.set(key, { type, numbers, amountCents: (prev?.amountCents ?? 0) + chip });
    playSound("chip");
    commit(next);
  }

  function double() {
    setResult(null);
    const next = new Map([...bets].map(([k, b]) => [k, { ...b, amountCents: b.amountCents * 2 }]));
    commit(next);
  }

  async function spin() {
    if (spinning || bets.size === 0) return;
    setSpinning(true);
    setError(null);
    setResult(null);
    const placed = bets;
    playSound("click");
    let res: SpinResponse;
    try {
      res = await api<SpinResponse>("/api/roulette/spin", { bets: [...placed.values()] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Fehler beim Drehen.");
      setSpinning(false);
      return;
    }
    update({ balanceCents: res.balanceCents - res.totalWinCents, pending: null, rescue: res.rescue });
    // Auf dem Handy liegt der Tisch unter dem Kessel → Kessel ins Bild holen
    if (wheelBox.current && wheelBox.current.getBoundingClientRect().bottom < 80) {
      wheelBox.current.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
    const ms = reduced ? 0 : settings.turbo ? 1800 : 4500;
    const rolling = reduced ? null : startLoop("rouletteBall");
    // Kugel klackert über die Fächer – immer langsamer
    let alive = !reduced;
    (async () => {
      const t0 = performance.now();
      while (alive) {
        const p = Math.min(1, (performance.now() - t0) / ms);
        if (p > 0.55) playSound("ball");
        await new Promise((r) => setTimeout(r, 60 + p * p * 380));
      }
    })();
    await wheel.current?.spinTo(res.number, ms);
    alive = false;
    rolling?.();
    playSound("stop");
    setHistory((h) => [res.number, ...h].slice(0, 12));
    setResult({ number: res.number, win: res.totalWinCents, bet: res.totalBetCents });
    update({ balanceCents: res.balanceCents });
    if (res.totalWinCents > 0) playSound(res.totalWinCents >= BIG_WIN_MULTIPLIER * res.totalBetCents ? "bigwin" : "win");
    if (res.totalWinCents >= BIG_WIN_MULTIPLIER * res.totalBetCents) setBigWin({ cents: res.totalWinCents, stake: res.totalBetCents });
    setLastBets(placed);
    // Chips bleiben zur Anzeige der Gewinnfelder liegen, bis neu gesetzt wird
    setUndo([]);
    setSpinning(false);
  }

  return (
    <div className="space-y-3">
      <Cabinet theme={THEMES.roulette} title="Roulette" subtitle="EUROPÄISCH · EINE NULL">
        <div className="grid gap-3 md:grid-cols-[1fr_1.1fr]">
          <div className="space-y-2">
            <div ref={wheelBox} className="relative mx-auto aspect-square w-4/5 max-w-[360px] scroll-mt-24 md:w-full">
              <Wheel ref={wheel} highlight={result?.number ?? null} />
              {result && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div
                    className={`animate-pop flex h-20 w-20 flex-col items-center justify-center rounded-full text-3xl font-black text-white ring-4 ring-amber-300 ${colorOf(result.number) === "red" ? "bg-red-700" : colorOf(result.number) === "black" ? "bg-zinc-900" : "bg-green-700"}`}
                  >
                    {result.number}
                    <span className="text-[9px] font-bold">{COLOR_NAME[colorOf(result.number)]}</span>
                  </div>
                </div>
              )}
            </div>
            <NumberHistory numbers={history} />
            <div className="grid grid-cols-3 gap-1.5">
              <LedDisplay label="GUTHABEN" cents={me.balanceCents} color="amber" size="sm" />
              <LedDisplay label="EINSATZ" cents={total} size="sm" />
              <LedDisplay label="GEWINN" cents={result?.win ?? 0} color="green" size="sm" />
            </div>
            <div className="min-h-6 text-center text-sm font-bold" role="status">
              {result &&
                (result.win > 0 ? (
                  <span className="text-amber-300">Gewonnen: {formatCredits(result.win)}</span>
                ) : (
                  <span className="text-zinc-400">Leider nichts – {result.number} {COLOR_NAME[colorOf(result.number)]}</span>
                ))}
            </div>
          </div>
          <div className="space-y-2">
            <ChipSelector value={chip} onChange={setChip} disabled={spinning} />
            <BettingTable bets={bets} onBet={place} winning={spinning ? null : (result?.number ?? null)} disabled={spinning} />
            <div className="grid grid-cols-4 gap-1.5">
              <MachineButton
                color="white"
                disabled={spinning || bets.size === 0}
                onClick={() => {
                  setUndo((u) => [...u, bets]);
                  setBets(new Map());
                  setResult(null);
                }}
              >
                Löschen
              </MachineButton>
              <MachineButton
                color="blue"
                disabled={spinning || undo.length === 0}
                onClick={() => {
                  setBets(undo[undo.length - 1]);
                  setUndo((u) => u.slice(0, -1));
                }}
              >
                Zurück
              </MachineButton>
              <MachineButton
                color="purple"
                disabled={spinning || !lastBets}
                onClick={() => {
                  if (!lastBets) return;
                  setResult(null);
                  commit(new Map(lastBets));
                }}
              >
                Wieder&shy;holen
              </MachineButton>
              <MachineButton color="yellow" disabled={spinning || bets.size === 0} onClick={double}>
                Verdop&shy;peln
              </MachineButton>
            </div>
            <MachineButton color="green" big className="w-full" disabled={spinning || bets.size === 0 || me.rescue.spinsLeft > 0} onClick={spin}>
              {spinning ? "Rien ne va plus …" : `Drehen (${formatCredits(total)})`}
            </MachineButton>
            <p className="text-center text-[11px] text-zinc-500">
              Tippe auf Kanten/Kreuzungen für Cheval, Carré, Transversalen · Limit {formatCredits(ROULETTE_MAX_TOTAL_BET_CENTS)} pro
              Runde, {formatCredits(ROULETTE_MAX_PLEIN_CENTS)} pro Zahl
            </p>
          </div>
        </div>
      </Cabinet>
      <div role="alert" aria-live="assertive">
        {error && <p className="rounded-lg border border-rose-800 bg-rose-950/70 px-3 py-2 text-sm text-rose-200">{error}</p>}
      </div>
      {me.rescue.spinsLeft > 0 && (
        <p className="rounded-lg border border-sky-800 bg-sky-950/60 px-3 py-2 text-sm text-sky-200">
          Spiele zuerst deine Rettungs-Freispiele am Automaten.
        </p>
      )}
      {bigWin && <BigWinOverlay cents={bigWin.cents} stakeCents={bigWin.stake} onClose={() => setBigWin(null)} />}
    </div>
  );
}
