import type { Locale } from "./i18n";

/**
 * A player's progress, worked out from the profile the server already returns (nothing new is stored):
 * a rank on a road of tiers, like a trophy road, and badges to collect. Every badge rests on totals or records
 * that only go up, so a badge once earned is never taken away.
 */
export type Stats = { trivia_answered: number | null; daily_days: number; daily_perfect: number; picks: number; pred_total: number };

export const xpOf = (s: Stats) => (s.trivia_answered ?? 0) * 4 + s.daily_days * 10 + s.daily_perfect * 10 + s.picks * 5;

export const TIERS: { at: number; tr: string; en: string; tone: string }[] = [
  { at: 0, tr: "Acemi", en: "Rookie", tone: "bg-white/15 text-white" },
  { at: 40, tr: "Ajan", en: "Agent", tone: "tone-cyan" },
  { at: 120, tr: "Kahraman", en: "Hero", tone: "tone-red" },
  { at: 250, tr: "Yenilmez", en: "Unstoppable", tone: "tone-gold" },
  { at: 450, tr: "Efsane", en: "Legend", tone: "tone-gold" },
  { at: 750, tr: "Kozmik", en: "Cosmic", tone: "tone-gold" },
];

export function tierOf(xp: number) {
  let i = 0;
  while (i + 1 < TIERS.length && xp >= TIERS[i + 1].at) i++;
  const next = TIERS[i + 1] ?? null;
  const pct = next ? (xp - TIERS[i].at) / (next.at - TIERS[i].at) : 1;
  return { i, tier: TIERS[i], next, pct, toNext: next ? next.at - xp : 0 };
}

type Badge = { id: string; icon: string; tr: [string, string]; en: [string, string]; ok: (s: Stats) => boolean };
export const BADGES: Badge[] = [
  { id: "day1", icon: "📅", tr: ["İlk görev", "Bir günlük seti bitir"], en: ["First mission", "Finish a daily set"], ok: (s) => s.daily_days >= 1 },
  { id: "day7", icon: "🗓️", tr: ["Müdavim", "7 gün günlük oyna"], en: ["Regular", "Play 7 daily sets"], ok: (s) => s.daily_days >= 7 },
  { id: "day30", icon: "🏛️", tr: ["Bir ay nöbet", "30 gün günlük oyna"], en: ["A month on watch", "Play 30 daily sets"], ok: (s) => s.daily_days >= 30 },
  { id: "perfect1", icon: "⭐", tr: ["Kusursuz", "Bir günde 5/5"], en: ["Flawless", "5/5 in a day"], ok: (s) => s.daily_perfect >= 1 },
  { id: "perfect5", icon: "🌟", tr: ["Beş yıldız", "5 kusursuz gün"], en: ["Five stars", "5 flawless days"], ok: (s) => s.daily_perfect >= 5 },
  { id: "run10", icon: "⚡", tr: ["Kıvılcım", "Sonsuz'da 10 doğru"], en: ["Spark", "10 right in Endless"], ok: (s) => (s.trivia_answered ?? 0) >= 10 },
  { id: "run25", icon: "🔥", tr: ["Alev", "Sonsuz'da 25 doğru"], en: ["Blaze", "25 right in Endless"], ok: (s) => (s.trivia_answered ?? 0) >= 25 },
  { id: "run50", icon: "💥", tr: ["Durdurulamaz", "Sonsuz'da 50 doğru"], en: ["Unstoppable", "50 right in Endless"], ok: (s) => (s.trivia_answered ?? 0) >= 50 },
  { id: "pick1", icon: "🔮", tr: ["İlk kehanet", "Bir tahmin yap"], en: ["First call", "Make a prediction"], ok: (s) => s.picks >= 1 },
  { id: "pickAll", icon: "👁️", tr: ["Tam kâhin", "Tüm soruları tahmin et"], en: ["Full seer", "Call every question"], ok: (s) => s.pred_total > 0 && s.picks >= s.pred_total },
];
export const badgeText = (b: Badge, l: Locale) => (l === "tr" ? b.tr : b.en);
export const tierName = (t: (typeof TIERS)[number], l: Locale) => (l === "tr" ? t.tr : t.en);
