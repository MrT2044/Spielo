"use client";

export const CHIPS = [20, 50, 100, 200, 500, 1000] as const;

const CHIP_COLOR: Record<number, string> = {
  20: "#9ca3af",
  50: "#ef4444",
  100: "#3b82f6",
  200: "#22c55e",
  500: "#a855f7",
  1000: "#f59e0b",
};

export function chipLabel(cents: number) {
  const v = cents / 100;
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", ",").replace(/0$/, "");
}

function colorFor(amount: number) {
  let c = CHIP_COLOR[20];
  for (const v of CHIPS) if (amount >= v) c = CHIP_COLOR[v];
  return c;
}

export function Chip({ amount, size = 28, selected = false }: { amount: number; size?: number; selected?: boolean }) {
  const color = colorFor(amount);
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-black text-white shadow-[0_2px_4px_rgba(0,0,0,0.7)] ${selected ? "ring-2 ring-white ring-offset-2 ring-offset-black" : ""}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(8, size * 0.36),
        background: `radial-gradient(circle, ${color} 52%, #fff 53%, #fff 60%, ${color} 61%)`,
        border: "2px dashed rgba(255,255,255,0.85)",
        textShadow: "0 1px 1px #000",
      }}
    >
      {chipLabel(amount)}
    </span>
  );
}

export function ChipSelector({ value, onChange, disabled }: { value: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-1" role="radiogroup" aria-label="Chip-Wert">
      {CHIPS.map((c) => (
        <button
          key={c}
          role="radio"
          aria-checked={value === c}
          aria-label={`Chip ${chipLabel(c)} Credits`}
          disabled={disabled}
          onClick={() => onChange(c)}
          className={`rounded-full transition disabled:opacity-40 ${value === c ? "-translate-y-1" : ""}`}
        >
          <Chip amount={c} size={40} selected={value === c} />
        </button>
      ))}
    </div>
  );
}
