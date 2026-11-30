/* Eigenes Kartendesign (SVG). */
export type CardData = { rank: string; suit: "hearts" | "diamonds" | "clubs" | "spades"; color: "red" | "black" };

const SUIT_PATH: Record<CardData["suit"], string> = {
  hearts: "M50 85 C20 62 8 46 8 32 C8 20 18 12 29 12 C38 12 45 17 50 25 C55 17 62 12 71 12 C82 12 92 20 92 32 C92 46 80 62 50 85Z",
  diamonds: "M50 8 L84 50 L50 92 L16 50Z",
  clubs:
    "M50 10 C61 10 69 19 69 29 C69 34 67 38 64 41 C67 40 70 39 73 39 C84 39 92 47 92 58 C92 69 84 77 73 77 C64 77 57 72 54 65 C55 75 58 82 64 90 L36 90 C42 82 45 75 46 65 C43 72 36 77 27 77 C16 77 8 69 8 58 C8 47 16 39 27 39 C30 39 33 40 36 41 C33 38 31 34 31 29 C31 19 39 10 50 10Z",
  spades:
    "M50 8 C66 28 92 42 92 60 C92 72 83 80 72 80 C64 80 58 76 54 70 C55 79 58 85 64 92 L36 92 C42 85 45 79 46 70 C42 76 36 80 28 80 C17 80 8 72 8 60 C8 42 34 28 50 8Z",
};

export function SuitIcon({ suit, className = "" }: { suit: CardData["suit"]; className?: string }) {
  const red = suit === "hearts" || suit === "diamonds";
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path d={SUIT_PATH[suit]} fill={red ? "#d3132a" : "#111"} />
    </svg>
  );
}

const SUIT_NAME = { hearts: "Herz", diamonds: "Karo", clubs: "Kreuz", spades: "Pik" };

export function PlayingCard({ card, small = false }: { card: CardData | null; small?: boolean }) {
  const size = small ? "w-6 h-8 sm:w-8 sm:h-11 rounded" : "w-16 h-22 sm:w-28 sm:h-40 rounded-lg sm:rounded-xl";
  if (!card) {
    return (
      <div className={`${size} border-2 border-white/80 bg-[repeating-linear-gradient(45deg,#7a0f2e_0_6px,#a3173f_6px_12px)] shadow-lg`} aria-label="Verdeckte Karte">
        <div className="flex h-full items-center justify-center">
          <div className="h-1/2 w-1/2 rotate-45 rounded-sm border-2 border-amber-300/80" />
        </div>
      </div>
    );
  }
  const red = card.color === "red";
  return (
    <div
      className={`${size} relative border border-zinc-300 bg-white shadow-lg animate-pop`}
      aria-label={`${SUIT_NAME[card.suit]} ${card.rank}`}
    >
      <span className={`absolute left-1 top-0.5 font-black ${small ? "text-[9px] sm:text-[10px]" : "text-base sm:text-xl"} ${red ? "text-red-600" : "text-zinc-900"}`}>
        {card.rank}
      </span>
      <SuitIcon suit={card.suit} className={small ? "absolute bottom-0.5 right-0.5 h-3 w-3 sm:h-4 sm:w-4" : "absolute inset-0 m-auto h-1/2 w-1/2"} />
      {!small && (
        <span className={`absolute bottom-0.5 right-1 rotate-180 text-base font-black sm:text-xl ${red ? "text-red-600" : "text-zinc-900"}`}>{card.rank}</span>
      )}
    </div>
  );
}
