import type { InputHTMLAttributes } from "react";

export function Input({
  label,
  hint,
  id,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const inputId = id ?? props.name;
  return (
    <label htmlFor={inputId} className="block space-y-1">
      <span className="text-sm font-medium text-zinc-300">{label}</span>
      <input
        id={inputId}
        {...props}
        className={`w-full rounded-lg border border-zinc-700 bg-black/60 px-3 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30 ${className}`}
      />
      {hint && <span className="block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-rose-800 bg-rose-950/60 px-3 py-2 text-sm text-rose-200">
      {message}
    </p>
  );
}
