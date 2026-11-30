import { memo, type ReactElement } from "react";
import { FRUIT_SYMBOLS } from "./fruits";

const REGISTRY: Record<string, () => ReactElement> = { ...FRUIT_SYMBOLS };

export function registerSymbols(map: Record<string, () => ReactElement>) {
  Object.assign(REGISTRY, map);
}

export const SYMBOL_NAMES: Record<string, string> = {
  cherry: "Kirsche",
  lemon: "Zitrone",
  orange: "Orange",
  plum: "Pflaume",
  grape: "Traube",
  melon: "Melone",
  seven: "Sieben",
  star: "Stern",
  bell: "Glocke",
  bar: "BAR",
  wild: "Wild",
  ten: "10",
  jack: "J",
  queen: "Q",
  king: "K",
  ace: "A",
  mask: "Jade-Maske",
  calendar: "Kalenderstein",
  jaguar: "Jaguar-Statue",
  explorer: "Abenteurerin",
  codex: "Codex",
};

export const SymbolIcon = memo(function SymbolIcon({ id }: { id: string }) {
  const C = REGISTRY[id];
  return (
    <span className="block h-full w-full [&>svg]:h-full [&>svg]:w-full" role="img" aria-label={SYMBOL_NAMES[id] ?? id}>
      {C ? <C /> : null}
    </span>
  );
});
