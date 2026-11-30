export const APP_NAME = "Casino"; // Platzhalter, frei änderbar
export const START_BALANCE_CENTS = 10_000; // 100,00 Credits
export const BET_LEVELS_CENTS = [20, 40, 60, 100, 200, 400, 600, 1000] as const;
export const MIN_BET_CENTS = 20;
export const RESCUE_SPINS = 10;
export const RESCUE_BET_CENTS = 100;
export const RESCUE_COOLDOWN_MIN = 30;
export const CARD_GAMBLE_MAX_DOUBLES = 5;
export const CARD_GAMBLE_MAX_AMOUNT_CENTS = 50_000;
export const LADDER_STEPS_CENTS = [
  20, 40, 60, 100, 140, 200, 300, 400, 600, 1000, 1400, 2000, 3000, 4000, 6000, 10000, 14000, 20000,
  30000, 40000, 60000, 100000,
] as const;
export const ROULETTE_MAX_TOTAL_BET_CENTS = 10_000;
export const ROULETTE_MAX_PLEIN_CENTS = 1_000;
export const BIG_WIN_MULTIPLIER = 50;
export const ACTION_MIN_INTERVAL_MS = 250;
export const SESSION_DAYS = 30;
export const SESSION_REFRESH_DAYS = 15;
export const PLAY_MONEY_NOTICE = "Nur Spielgeld – keine Einzahlung, keine Auszahlung, kein Echtgeld.";
