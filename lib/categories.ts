import type { Locale } from "./i18n";
/** Question categories (as stored on each trivia question). */
export const CATEGORIES: Record<string, [string, string]> = {
  film: ["Filmler", "Films"], hero: ["Kahramanlar", "Heroes"], villain: ["Kötüler", "Villains"],
  world: ["Dünyalar", "Worlds"], doomsday: ["Doomsday", "Doomsday"],
};
export const catLabel = (c: string | null | undefined, l: Locale) => (c && CATEGORIES[c] ? CATEGORIES[c][l === "tr" ? 0 : 1] : null);
