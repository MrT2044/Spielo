import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const styles: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-amber-400 to-orange-600 text-black shadow-[0_0_16px_rgba(251,146,60,0.45)] hover:brightness-110",
  secondary: "bg-zinc-800 text-zinc-100 ring-1 ring-zinc-600 hover:bg-zinc-700",
  danger: "bg-gradient-to-b from-rose-500 to-red-700 text-white hover:brightness-110",
  ghost: "text-zinc-300 hover:text-white hover:bg-white/5",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`rounded-xl px-4 py-2.5 font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${styles[variant]} ${className}`}
    />
  );
}
