export const GAME_NAMES: Record<string, string> = {
  classic: "Früchte-Feuer",
  book: "Codex des Jaguars",
  multiwild: "Glücks-Wilds",
  roulette: "Roulette",
};

export function gameName(slug: string) {
  return GAME_NAMES[slug] ?? slug;
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Berlin",
  });
}
