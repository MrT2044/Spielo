"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Cabinet, THEMES } from "@/components/cabinet/Cabinet";
import { LedDisplay } from "@/components/cabinet/LedDisplay";
import { MachineButton } from "@/components/cabinet/MachineButton";
import { CardGamble } from "@/components/gamble/CardGamble";
import { RiskLadder } from "@/components/gamble/RiskLadder";
import type { CardData } from "@/components/gamble/PlayingCard";
import { SymbolIcon } from "@/components/symbols";
import { useBalance, type MeData, type PendingInfo, type RescueInfo } from "@/hooks/useBalance";
import { useCountUp } from "@/hooks/useCountUp";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { setSettings, useSettings } from "@/hooks/useSettings";
import { playSound } from "@/hooks/useSound";
import { api, ApiError } from "@/lib/api-client";
import {
  BET_LEVELS_CENTS,
  BIG_WIN_MULTIPLIER,
  CARD_GAMBLE_MAX_AMOUNT_CENTS,
  CARD_GAMBLE_MAX_DOUBLES,
  LADDER_STEPS_CENTS,
  RESCUE_BET_CENTS,
} from "@/lib/config";
import { formatCredits } from "@/lib/money";
import type { ExpandingWin, Grid, LineWin, ScatterWin } from "@/games/slots/types";
import { AutostartModal, type AutoConfig } from "./AutostartModal";
import { BigWinOverlay } from "./BigWinOverlay";
import { FreeSpinBanner, FreeSpinIntro } from "./FreeSpinBanner";
import type { MachineInfo } from "./machine-info";
import { PaytableModal } from "./PaytableModal";
import { Reels, type ReelsHandle } from "./Reels";
import { WinLines } from "./WinLines";

type Outcome = {
  grid: Grid;
  finalGrid?: Grid;
  lineWins: LineWin[];
  scatterWin: ScatterWin | null;
  scatterCount: number;
  wildReels?: { reel: number; multiplier: number }[];
  expanding?: ExpandingWin | null;
  winCents: number;
  retrigger?: number;
};
type SpinResponse = {
  roundId: number;
  base: Outcome;
  freeSpins: { special: string; awarded: number; spins: Outcome[]; totalCents: number } | null;
  totalWinCents: number;
  stakeCents: number;
  balanceCents: number;
  pending: PendingInfo;
  rescue: RescueInfo;
};
type StateResponse = { balanceCents: number; pending: PendingInfo; rescue: RescueInfo };

const REEL_BG: Record<string, string> = {
  classic: "from-zinc-300 via-white to-zinc-300",
  book: "from-[#b9a57a] via-[#efe4c8] to-[#b9a57a]",
  multiwild: "from-[#140726] via-[#2b1150] to-[#140726]",
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ladderEntryIndex = (amount: number) => {
  if (amount < LADDER_STEPS_CENTS[0] || amount >= LADDER_STEPS_CENTS[LADDER_STEPS_CENTS.length - 1]) return null;
  let idx = 0;
  LADDER_STEPS_CENTS.forEach((v, i) => v <= amount && (idx = i));
  return idx;
};

export function SlotMachine({ info }: { info: MachineInfo }) {
  const { me, update } = useBalance();
  const settings = useSettings();
  const reduced = useReducedMotion();
  const reels = useRef<ReelsHandle>(null);
  const theme = THEMES[info.slug] ?? THEMES.classic;

  const [betIdx, setBetIdx] = useState(3);
  const [busy, setBusy] = useState(false);
  const [highlight, setHighlight] = useState<Set<string>>(new Set());
  const [lines, setLines] = useState<LineWin[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const win = useCountUp(me.pending?.amountCents ?? 0);
  const [showPaytable, setShowPaytable] = useState(false);
  const [showAuto, setShowAuto] = useState(false);
  const [auto, setAuto] = useState<(AutoConfig & { left: number }) | null>(null);
  const autoRef = useRef(auto);
  useEffect(() => {
    autoRef.current = auto;
  }, [auto]);
  const [bigWin, setBigWin] = useState<{ cents: number; stake: number } | null>(null);

  // Risiko
  const [gambleView, setGambleView] = useState<"cards" | null>(me.pending?.mode === "cards" ? "cards" : null);
  const [card, setCard] = useState<CardData | null>(null);
  const [cardMsg, setCardMsg] = useState<string | null>(null);
  const [chase, setChase] = useState(false);

  // Feature-Darstellung (Buch / Multi-Wild)
  const [fs, setFs] = useState<{ special: string; index: number; total: number; winCents: number } | null>(null);
  const [fsIntro, setFsIntro] = useState<{ special: string; count: number } | null>(null);
  const [wildOverlay, setWildOverlay] = useState<Map<number, number>>(new Map());
  const [expandReels, setExpandReels] = useState<{ symbol: string; reels: number[] } | null>(null);

  const rescueHere = me.rescue.spinsLeft > 0 && me.rescue.game === info.slug;
  const rescueElsewhere = me.rescue.spinsLeft > 0 && me.rescue.game !== info.slug;
  const bet = rescueHere ? RESCUE_BET_CENTS : BET_LEVELS_CENTS[betIdx];
  const pending = me.pending;
  const ladderActive = pending?.mode === "ladder";
  const cardActive = gambleView === "cards" || pending?.mode === "cards";
  const canAfford = rescueHere || me.balanceCents + (pending?.amountCents ?? 0) >= bet;

  const applyState = useCallback(
    (s: Partial<MeData>) => update({ ...s }),
    [update],
  );

  function clearWinDisplay() {
    setHighlight(new Set());
    setLines([]);
    setWildOverlay(new Map());
    setExpandReels(null);
    setMessage(null);
  }

  function showOutcomeWins(o: Outcome) {
    const hl = new Set<string>();
    o.lineWins.forEach((w) => w.positions.forEach(([r, row]) => hl.add(`${r}-${row}`)));
    o.scatterWin?.positions.forEach(([r, row]) => hl.add(`${r}-${row}`));
    if (o.expanding) o.expanding.reels.forEach((r) => [0, 1, 2].forEach((row) => hl.add(`${r}-${row}`)));
    if (o.wildReels) o.wildReels.forEach(({ reel }) => [0, 1, 2].forEach((row) => hl.add(`${reel}-${row}`)));
    setHighlight(hl);
    setLines(o.lineWins);
  }

  /** Spielt ein Ergebnis auf den Walzen ab (ohne neuen Request). */
  async function playOutcome(o: Outcome, opts: { tension?: boolean } = {}) {
    // Spannungs-Stopp: bei 2 Scattern auf Walze 1–4 laufen die restlichen Walzen länger
    const extra = [0, 0, 0, 0, 0];
    if (opts.tension && info.scatter) {
      let seen = 0;
      for (let r = 0; r < 4; r++) {
        if (o.grid[r].includes(info.scatter.symbol)) seen++;
        if (seen === 2 && r < 4) {
          for (let k = r + 1; k < 5; k++) extra[k] = settings.turbo ? 2 : 5;
          break;
        }
      }
    }
    await reels.current?.stop(o.grid, extra);
    if (o.wildReels?.length) {
      for (const w of o.wildReels) {
        setWildOverlay((m) => new Map(m).set(w.reel, w.multiplier));
        playSound("win");
        await wait(settings.turbo || reduced ? 120 : 380);
      }
    }
    if (o.expanding) {
      setExpandReels({ symbol: o.expanding.symbol, reels: o.expanding.reels });
      playSound("fanfare");
      await wait(settings.turbo || reduced ? 200 : 700);
    }
    if (o.winCents > 0) {
      showOutcomeWins(o);
      playSound("win");
    }
  }

  async function playFreeSpins(res: SpinResponse) {
    const f = res.freeSpins!;
    setFsIntro({ special: f.special, count: 10 });
    playSound("fanfare");
    await wait(reduced ? 600 : 2600);
    setFsIntro(null);
    let total = 0;
    let awarded = 10;
    for (let i = 0; i < f.spins.length; i++) {
      const o = f.spins[i];
      setFs({ special: f.special, index: i + 1, total: awarded, winCents: total });
      clearWinDisplay();
      reels.current?.start();
      await wait(settings.turbo ? 80 : 220);
      await playOutcome(o, { tension: true });
      if (o.winCents > 0) {
        await win.countTo(res.base.winCents + total + o.winCents, settings.turbo ? 250 : 700);
        total += o.winCents;
        setFs({ special: f.special, index: i + 1, total: awarded, winCents: total });
        await wait(settings.turbo ? 250 : 700);
      } else {
        await wait(settings.turbo ? 120 : 300);
      }
      if (o.retrigger) {
        awarded += o.retrigger;
        setMessage(`+${o.retrigger} FREISPIELE!`);
        playSound("fanfare");
        await wait(1200);
        setMessage(null);
      }
    }
    setFs(null);
    setMessage(`FREISPIELE: ${formatCredits(f.totalCents)}`);
  }

  async function spin(): Promise<SpinResponse | null> {
    if (busy) return null;
    setBusy(true);
    setError(null);
    setGambleView(null);
    setCard(null);
    setCardMsg(null);
    clearWinDisplay();
    win.set(0);
    playSound("click");
    reels.current?.start();
    let res: SpinResponse;
    try {
      res = await api<SpinResponse>(`/api/slots/${info.slug}/spin`, rescueHere ? { rescue: true } : { betCents: bet });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Fehler beim Drehen.");
      await reels.current?.stop(info.initialGrid);
      setBusy(false);
      setAuto(null);
      return null;
    }
    // Einsatz ist abgebucht, Gewinn noch offen
    applyState({ balanceCents: res.balanceCents, rescue: res.rescue, pending: null });
    await playOutcome(res.base, { tension: info.hasFreeSpins });
    if (res.base.winCents > 0) {
      await win.countTo(res.base.winCents, settings.turbo || reduced ? 200 : Math.min(1500, 300 + res.base.winCents / 4));
    }
    if (res.freeSpins) await playFreeSpins(res);
    if (res.totalWinCents >= BIG_WIN_MULTIPLIER * res.stakeCents) {
      setBigWin({ cents: res.totalWinCents, stake: res.stakeCents });
      playSound("bigwin");
    }
    win.set(res.totalWinCents);
    applyState({ balanceCents: res.balanceCents, pending: res.pending, rescue: res.rescue });
    setBusy(false);
    return res;
  }

  async function collect() {
    if (!pending) return;
    setBusy(true);
    try {
      const s = await api<StateResponse>("/api/gamble/collect", {});
      applyState(s);
      playSound("win");
      setGambleView(null);
      setCardMsg(null);
      await win.countTo(0, 400, false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Fehler beim Annehmen.");
    } finally {
      setBusy(false);
    }
  }

  async function guess(color: "red" | "black") {
    setBusy(true);
    setCardMsg(null);
    playSound("card");
    try {
      const [r] = await Promise.all([
        api<StateResponse & { won: boolean; card: CardData; amountCents: number; canContinue: boolean; autoCollected: boolean }>(
          "/api/gamble/cards",
          { color },
        ),
        wait(reduced ? 0 : 450),
      ]);
      setCard(r.card);
      playSound(r.won ? "win" : "lose");
      win.set(r.amountCents);
      applyState(r);
      if (!r.won) {
        setCardMsg("Leider verloren!");
        await wait(1300);
        setGambleView(null);
        setCard(null);
        setCardMsg(null);
      } else if (r.autoCollected) {
        setCardMsg(`Gewonnen! ${formatCredits(r.amountCents)} – Limit erreicht, automatisch angenommen.`);
        await wait(1600);
        setGambleView(null);
        setCard(null);
        win.set(0);
      } else {
        setCardMsg(`Gewonnen! ${formatCredits(r.amountCents)}`);
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Fehler beim Risiko.");
    } finally {
      setBusy(false);
    }
  }

  async function ladderStart() {
    setBusy(true);
    setGambleView(null);
    try {
      const r = await api<StateResponse & { ladderIndex: number; amountCents: number; paidOutRemainderCents: number }>(
        "/api/gamble/ladder/start",
        {},
      );
      applyState(r);
      win.set(r.amountCents);
      if (r.paidOutRemainderCents > 0) setMessage(`${formatCredits(r.paidOutRemainderCents)} Rest ausgezahlt`);
      playSound("ladder");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Fehler bei der Leiter.");
    } finally {
      setBusy(false);
    }
  }

  async function ladderStep() {
    setBusy(true);
    setMessage(null);
    setChase(true);
    const chaseSound = setInterval(() => playSound("ladder"), 120);
    try {
      const [r] = await Promise.all([
        api<StateResponse & { won: boolean; ladderIndex: number; amountCents: number; autoCollected: boolean }>(
          "/api/gamble/ladder/step",
          {},
        ),
        wait(reduced ? 0 : 1000),
      ]);
      clearInterval(chaseSound);
      setChase(false);
      win.set(r.amountCents);
      if (!r.won) {
        playSound("lose");
        setMessage("Leider verloren!");
      } else if (r.autoCollected) {
        playSound("bigwin");
        setMessage(`HÖCHSTE STUFE! ${formatCredits(r.amountCents)}`);
        win.set(0);
      } else {
        playSound("win");
      }
      applyState(r);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Fehler bei der Leiter.");
    } finally {
      clearInterval(chaseSound);
      setChase(false);
      setBusy(false);
    }
  }

  // Autostart: Spins nacheinander, Gewinne werden automatisch angenommen (kein Risiko).
  useEffect(() => {
    if (!auto || busy) return;
    let cancelled = false;
    (async () => {
      await wait(settings.turbo ? 150 : 400);
      if (cancelled || !autoRef.current) return;
      const res = await spin();
      if (!res) return;
      const a = autoRef.current;
      if (!a) return;
      const stop =
        (a.stopOnFreeSpins && !!res.freeSpins) ||
        (a.stopWinCents !== null && res.totalWinCents >= a.stopWinCents) ||
        (a.stopBalanceCents !== null && res.balanceCents + res.totalWinCents < a.stopBalanceCents);
      setAuto(stop || a.left <= 1 ? null : { ...a, left: a.left - 1 });
    })();
    return () => {
      cancelled = true;
    };
  }, [auto, busy]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tastatur: Leertaste = Start
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "BUTTON" || t.tagName === "TEXTAREA") return;
      e.preventDefault();
      if (!busy && !auto && !cardActive && !ladderActive && canAfford && !rescueElsewhere) void spin();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const entryHint = pending && !pending.mode ? ladderEntryIndex(pending.amountCents) : null;
  const cardAllowed =
    !!pending &&
    pending.mode !== "ladder" &&
    pending.cardDoubles < CARD_GAMBLE_MAX_DOUBLES &&
    pending.amountCents <= CARD_GAMBLE_MAX_AMOUNT_CENTS;
  const ladderAllowed = !!pending && (pending.mode === null ? entryHint !== null : false);
  const history = useMemo(() => (pending?.cardHistory ?? []) as CardData[], [pending]);
  const gambleLocked = !!auto || busy;

  const startLabel = ladderActive
    ? "Hoch"
    : rescueHere
      ? `Freispiel (${me.rescue.spinsLeft} übrig)`
      : auto
        ? `Stopp (${auto.left})`
        : "Start";

  function onStart() {
    if (auto) {
      setAuto(null);
      return;
    }
    if (ladderActive) void ladderStep();
    else void spin();
  }

  return (
    <div className="space-y-3">
      <Cabinet theme={theme} title={info.displayName} subtitle={`${info.lines} GEWINNLINIEN`}>
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <div className="relative">
              <Reels
                ref={reels}
                initial={info.initialGrid}
                symbols={info.symbols}
                highlight={highlight}
                dim={highlight.size > 0}
                turbo={settings.turbo}
                reducedMotion={reduced}
                cellBg={REEL_BG[info.slug]}
                overlay={(r) =>
                  wildOverlay.has(r) ? (
                    <div className="absolute inset-0 z-[1] flex flex-col items-center justify-center bg-gradient-to-b from-fuchsia-700 via-purple-900 to-fuchsia-700 animate-pop">
                      <div className="h-1/2 w-full p-1">
                        <SymbolIcon id={info.wildSymbol ?? "wild"} />
                      </div>
                      <span className="rounded-full bg-amber-400 px-2 text-lg font-black text-black shadow-[0_0_12px_#fbbf24] sm:text-2xl">
                        ×{wildOverlay.get(r)}
                      </span>
                    </div>
                  ) : expandReels?.reels.includes(r) ? (
                    <div className="absolute inset-0 z-[1] flex flex-col bg-gradient-to-b from-amber-200 via-yellow-100 to-amber-200 animate-pop">
                      {[0, 1, 2].map((k) => (
                        <div key={k} className="flex-1 p-[7%]">
                          <SymbolIcon id={expandReels.symbol} />
                        </div>
                      ))}
                    </div>
                  ) : null
                }
              />
              <WinLines wins={lines} />
              {cardActive && pending && (
                <CardGamble
                  amountCents={pending.amountCents}
                  card={card}
                  history={history}
                  busy={busy}
                  canPlay={cardAllowed}
                  message={cardMsg}
                  onGuess={guess}
                />
              )}
              {fsIntro && <FreeSpinIntro special={fsIntro.special} count={fsIntro.count} symbols={info.symbols} />}
              {message && !cardActive && !fsIntro && (
                <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 mx-auto w-fit animate-pop rounded-lg bg-black/80 px-3 py-1 text-center text-sm font-black text-amber-300 ring-1 ring-amber-400/50">
                  {message}
                </div>
              )}
            </div>
            {fs && <FreeSpinBanner special={fs.special} index={fs.index} total={fs.total} winCents={fs.winCents} />}
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <LedDisplay label="GUTHABEN" cents={me.balanceCents} color="amber" />
              <LedDisplay label={rescueHere ? "FREISPIEL" : "EINSATZ"} cents={bet} />
              <LedDisplay label="GEWINN" cents={win.value} color="green" />
            </div>
          </div>
          <div className="w-14 shrink-0 sm:w-20">
            <RiskLadder index={ladderActive ? pending!.ladderIndex : null} chase={chase} entryHint={entryHint} active={ladderActive} />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
          <MachineButton color="blue" onClick={() => setShowPaytable(true)}>
            Gewinn&shy;plan
          </MachineButton>
          <MachineButton
            color="white"
            disabled={busy || !!auto || rescueHere || betIdx === 0 || cardActive || ladderActive}
            onClick={() => setBetIdx((i) => Math.max(0, i - 1))}
            aria-label="Einsatz verringern"
          >
            Einsatz −
          </MachineButton>
          <MachineButton
            color="white"
            disabled={busy || !!auto || rescueHere || betIdx === BET_LEVELS_CENTS.length - 1 || cardActive || ladderActive}
            onClick={() => setBetIdx((i) => Math.min(BET_LEVELS_CENTS.length - 1, i + 1))}
            aria-label="Einsatz erhöhen"
          >
            Einsatz +
          </MachineButton>
          <MachineButton
            color="purple"
            disabled={(busy && !auto) || rescueHere || rescueElsewhere || cardActive || ladderActive}
            lit={!!auto}
            onClick={() => (auto ? setAuto(null) : setShowAuto(true))}
          >
            Auto&shy;start
          </MachineButton>
          <MachineButton
            color="red"
            disabled={gambleLocked || !cardAllowed || cardActive}
            lit={!!pending && !pending.mode && !busy && !auto}
            onClick={() => setGambleView("cards")}
          >
            Risiko
          </MachineButton>
          <MachineButton color="yellow" disabled={gambleLocked || !ladderAllowed} onClick={ladderStart}>
            Leiter
          </MachineButton>
          <MachineButton color="green" disabled={gambleLocked || !pending} lit={!!pending && !busy && !auto} onClick={collect}>
            Anneh&shy;men
          </MachineButton>
          <MachineButton
            color={ladderActive ? "yellow" : "green"}
            big
            className="col-span-1 sm:col-span-1"
            disabled={
              (!auto && busy) ||
              cardActive ||
              (!ladderActive && (!canAfford || rescueElsewhere)) ||
              (ladderActive && (pending?.ladderIndex ?? 0) >= LADDER_STEPS_CENTS.length - 1)
            }
            onClick={onStart}
          >
            {startLabel}
          </MachineButton>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              className="accent-amber-400"
              checked={settings.turbo}
              onChange={(e) => setSettings({ turbo: e.target.checked })}
            />
            Turbo
          </label>
          {pending && pending.game !== info.slug && <span>Offener Gewinn aus anderem Spiel</span>}
          <span>Leertaste = Start</span>
        </div>
      </Cabinet>

      <div role="alert" aria-live="assertive">
        {error && (
          <p className="rounded-lg border border-rose-800 bg-rose-950/70 px-3 py-2 text-sm text-rose-200">{error}</p>
        )}
      </div>
      {rescueElsewhere && (
        <p className="rounded-lg border border-sky-800 bg-sky-950/60 px-3 py-2 text-sm text-sky-200">
          Deine Rettungs-Freispiele laufen in einem anderen Automaten.{" "}
          <Link href={`/slots/${me.rescue.game}`} className="underline">
            Dorthin wechseln
          </Link>
        </p>
      )}
      {!canAfford && !rescueHere && !rescueElsewhere && !pending && (
        <p className="rounded-lg border border-amber-800 bg-amber-950/60 px-3 py-2 text-sm text-amber-200">
          Nicht genug Guthaben für diesen Einsatz.{" "}
          {me.rescue.broke && (
            <Link href="/lobby" className="underline">
              Zur Lobby (Rettungs-Freispiele)
            </Link>
          )}
        </p>
      )}

      {showPaytable && <PaytableModal info={info} stakeCents={bet} onClose={() => setShowPaytable(false)} />}
      {showAuto && (
        <AutostartModal
          onClose={() => setShowAuto(false)}
          hasFreeSpins={info.hasFreeSpins}
          onStart={(cfg) => {
            setShowAuto(false);
            setAuto({ ...cfg, left: cfg.spins });
          }}
        />
      )}
      {bigWin && <BigWinOverlay cents={bigWin.cents} stakeCents={bigWin.stake} onClose={() => setBigWin(null)} />}
    </div>
  );
}
