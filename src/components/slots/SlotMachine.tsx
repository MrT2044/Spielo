"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Cabinet, THEMES } from "@/components/cabinet/Cabinet";
import { LedDisplay } from "@/components/cabinet/LedDisplay";
import { MachineButton } from "@/components/cabinet/MachineButton";
import { CardGamble } from "@/components/gamble/CardGamble";
import { RiskLadder, type LadderClimbResult } from "@/components/gamble/RiskLadder";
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
type WinItem = { label: string; positions: [number, number][]; line?: LineWin };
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
  const [winItems, setWinItems] = useState<WinItem[]>([]);
  const [winIdx, setWinIdx] = useState(-1);
  const [extraHl, setExtraHl] = useState<Set<string>>(new Set());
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
  const [ladderOutcome, setLadderOutcome] = useState<"won" | "lost" | "top" | null>(null);
  const [ladderMsg, setLadderMsg] = useState<string | null>(null);
  const [ladderLastIdx, setLadderLastIdx] = useState<number | null>(null);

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
    setWinItems([]);
    setWinIdx(-1);
    setExtraHl(new Set());
    setWildOverlay(new Map());
    setExpandReels(null);
    setMessage(null);
  }

  function showOutcomeWins(o: Outcome) {
    const items: WinItem[] = o.lineWins.map((w) => ({
      label: `LINIE ${w.line} · ${formatCredits(w.winCents)}${w.multiplier ? ` (×${w.multiplier})` : ""}`,
      positions: w.positions,
      line: w,
    }));
    if (o.scatterWin) {
      items.push({ label: `${o.scatterWin.count}× SCATTER · ${formatCredits(o.scatterWin.winCents)}`, positions: o.scatterWin.positions });
    }
    if (o.expanding) {
      items.push({
        label: `SONDERSYMBOL · ${formatCredits(o.expanding.winCents)}`,
        positions: o.expanding.reels.flatMap((r) => [0, 1, 2].map((row) => [r, row] as [number, number])),
      });
    }
    const extra = new Set<string>();
    o.wildReels?.forEach(({ reel }) => [0, 1, 2].forEach((row) => extra.add(`${reel}-${row}`)));
    setExtraHl(extra);
    setWinItems(items);
    setWinIdx(-1);
  }

  // Gewinnlinien wie am Automaten nacheinander zeigen (erst alle, dann einzeln im Wechsel)
  useEffect(() => {
    if (winItems.length === 0) return;
    const id = setInterval(() => setWinIdx((i) => (i + 1) % winItems.length), winIdx === -1 ? 1400 : 1300);
    return () => clearInterval(id);
  }, [winItems, winIdx]);

  useEffect(() => {
    if (winIdx >= 0 && winItems[winIdx]) playSound("lineDing", { pitch: 1 + winIdx * 0.12 });
  }, [winIdx, winItems]);

  const highlight = useMemo(() => {
    const hl = new Set(extraHl);
    const list = winIdx === -1 ? winItems : winItems[winIdx] ? [winItems[winIdx]] : [];
    list.forEach((it) => it.positions.forEach(([r, row]) => hl.add(`${r}-${row}`)));
    return hl;
  }, [winItems, winIdx, extraHl]);
  const lines = useMemo(
    () => (winIdx === -1 ? winItems.flatMap((i) => (i.line ? [i.line] : [])) : winItems[winIdx]?.line ? [winItems[winIdx].line!] : []),
    [winItems, winIdx],
  );

  const stoppingGrid = useRef<Grid | null>(null);
  const stake = useRef(0);

  /** Sound je nach Gewinnhöhe; Multi-Wild-Treffer mit Multiplikator bekommen den Western-Sound. */
  function playWinSound(o: Outcome) {
    const x = o.winCents / Math.max(1, stake.current);
    if (o.lineWins.some((w) => (w.multiplier ?? 1) > 1)) playSound("western");
    else if (x >= 20) playSound("winBig");
    else if (x >= 5) playSound("winMid");
    else playSound("winSmall");
  }

  const onReelStop = useCallback(
    (r: number) => {
      const g = stoppingGrid.current;
      if (!g) return;
      if (info.wildSymbol && info.wildSymbol !== info.scatter?.symbol && g[r].includes(info.wildSymbol)) {
        playSound("wildLand", { pan: (r - 2) * 0.4 });
      } else if (info.scatter && g[r].includes(info.scatter.symbol)) {
        playSound("scatter");
      }
    },
    [info.wildSymbol, info.scatter],
  );

  /** Spielt ein Ergebnis auf den Walzen ab (ohne neuen Request). */
  async function playOutcome(o: Outcome, opts: { tension?: boolean } = {}) {
    // Spannungs-Stopp: bei 2 Scattern auf Walze 1–4 laufen die restlichen Walzen länger
    const extra = [0, 0, 0, 0, 0];
    if (opts.tension && info.scatter) {
      let seen = 0;
      for (let r = 0; r < 4; r++) {
        if (o.grid[r].includes(info.scatter.symbol)) seen++;
        if (seen === 2 && r < 4) {
          for (let k = r + 1; k < 5; k++) extra[k] = settings.turbo ? 300 : 850;
          break;
        }
      }
    }
    stoppingGrid.current = o.grid;
    await reels.current?.stop(o.grid, extra);
    stoppingGrid.current = null;
    if (o.wildReels?.length) {
      for (const w of o.wildReels) {
        setWildOverlay((m) => new Map(m).set(w.reel, w.multiplier));
        playSound("wildLand", { pan: (w.reel - 2) * 0.4 });
        await wait(settings.turbo || reduced ? 120 : 380);
      }
    }
    if (o.expanding) {
      setExpandReels({ symbol: o.expanding.symbol, reels: o.expanding.reels });
      playSound("gong");
      await wait(settings.turbo || reduced ? 200 : 700);
    }
    if (o.winCents > 0) {
      showOutcomeWins(o);
      playWinSound(o);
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
    stake.current = res.stakeCents;
    await playOutcome(res.base, { tension: info.hasFreeSpins });
    if (res.base.winCents > 0) {
      await win.countTo(res.base.winCents, settings.turbo || reduced ? 200 : Math.min(1500, 300 + res.base.winCents / 4));
    }
    if (res.freeSpins) await playFreeSpins(res);
    if (res.totalWinCents >= BIG_WIN_MULTIPLIER * res.stakeCents) {
      setBigWin({ cents: res.totalWinCents, stake: res.stakeCents });
      playSound("bigwin");
      playSound("coins");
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
      playSound("collect");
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
      playSound(r.won ? "winSmall" : "lose");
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
      setLadderOutcome(null);
      setLadderLastIdx(r.ladderIndex);
      setLadderMsg(r.paidOutRemainderCents > 0 ? `${formatCredits(r.paidOutRemainderCents)} Rest gutgeschrieben` : "Viel Glück!");
      playSound("ladderWin");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Fehler bei der Leiter.");
    } finally {
      setBusy(false);
    }
  }

  /** Fragt das Ergebnis beim Server an; die Leiter rastet erst ein und ruft dann commit() auf. */
  async function ladderStep(): Promise<LadderClimbResult | null> {
    setBusy(true);
    setLadderMsg(null);
    let r: StateResponse & { won: boolean; ladderIndex: number; amountCents: number; autoCollected: boolean };
    try {
      r = await api("/api/gamble/ladder/step", {});
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Fehler bei der Leiter.");
      setBusy(false);
      return null;
    }
    return {
      won: r.won,
      commit: async () => {
        if (!r.won) {
          setLadderOutcome("lost");
          setLadderLastIdx(null);
          setLadderMsg("Leider verloren!");
          win.set(0);
          applyState(r);
          setBusy(false);
          await wait(1500);
          setLadderOutcome(null);
          setLadderMsg(null);
        } else if (r.autoCollected) {
          setLadderLastIdx(r.ladderIndex);
          playSound("winBig");
          setLadderOutcome("top");
          setLadderMsg(`GANZ OBEN! ${formatCredits(r.amountCents)} gutgeschrieben`);
          win.set(r.amountCents);
          applyState(r);
          setBusy(false);
          await wait(2800);
          setLadderOutcome(null);
          setLadderMsg(null);
          win.set(0);
        } else {
          setLadderLastIdx(r.ladderIndex);
          win.set(r.amountCents);
          applyState(r);
          setBusy(false);
        }
      },
    };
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
      if (!busy && !auto && !cardActive && !ladderActive && ladderOutcome === null && canAfford && !rescueElsewhere) void spin();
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

  const ladderOpen = ladderActive || ladderOutcome !== null;
  const startLabel = rescueHere
      ? `Freispiel (${me.rescue.spinsLeft} übrig)`
      : auto
        ? `Stopp (${auto.left})`
        : "Start";

  function onStart() {
    if (auto) {
      setAuto(null);
      return;
    }
    void spin();
  }

  return (
    <div className="space-y-3">
      <Cabinet theme={theme} title={info.displayName} subtitle={`${info.lines} GEWINNLINIEN`}>
        <div className="relative">
          <div className="min-w-0">
            <div className="relative">
              <Reels
                ref={reels}
                initial={info.initialGrid}
                symbols={info.symbols}
                highlight={highlight}
                dim={highlight.size > 0}
                turbo={settings.turbo}
                cellBg={REEL_BG[info.slug]}
                onReelStop={onReelStop}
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
              {!message && !cardActive && !fsIntro && winIdx >= 0 && winItems[winIdx] && (
                <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 mx-auto w-fit rounded-lg bg-black/85 px-3 py-1 text-center font-mono text-sm font-black text-amber-300 ring-1 ring-amber-400/50">
                  {winItems[winIdx].label}
                </div>
              )}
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
          {ladderOpen && (
            <RiskLadder
              index={ladderActive ? (pending?.ladderIndex ?? null) : ladderLastIdx}
              amountCents={win.value}
              message={ladderMsg}
              busy={busy}
              canClimb={ladderActive && (pending?.ladderIndex ?? 0) < LADDER_STEPS_CENTS.length - 1}
              outcome={ladderOutcome}
              onClimb={ladderStep}
              onCollect={collect}
            />
          )}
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
            color="green"
            big
            lit={!busy && !auto && canAfford && !pending && !rescueElsewhere}
            disabled={(!auto && busy) || cardActive || ladderOpen || !canAfford || rescueElsewhere}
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
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              className="accent-amber-400"
              checked={settings.reduceMotion}
              onChange={(e) => setSettings({ reduceMotion: e.target.checked })}
            />
            Wenig Animation
          </label>
          {pending && pending.game !== info.slug && <span>Offener Gewinn aus anderem Spiel</span>}
          <span className="hidden sm:inline">Leertaste = Start</span>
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
