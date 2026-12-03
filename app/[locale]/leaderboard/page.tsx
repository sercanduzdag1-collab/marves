import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { rpc } from "@/lib/db";
import { Leaderboard } from "@/components/Leaderboard";

export const revalidate = 15;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params; return isLocale(locale) ? { title: DICT[locale].board.title } : {};
}

type Row = { nickname: string; score: number; correct?: number; answered?: number; streak?: number; plays?: number };
export default async function LeaderboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = DICT[locale].board;
  const top = (m: string) => rpc<Row[]>("mode_top", { m, n: 50 }).catch(() => []);
  const [daily, trivia, predict, doomsday, mystery, battle] = await Promise.all([
    rpc<Row[]>("daily_top", { n: 50 }).catch(() => []), rpc<Row[]>("trivia_top", { n: 50 }).catch(() => []), rpc<Row[]>("pred_board", { n: 50 }).catch(() => []),
    top("doomsday"), top("mystery"), top("battle"),
  ]);
  return (
    <div className="mx-auto max-w-3xl pt-8 pb-10 sm:pt-12">
      <h1 className="display ink rise mb-6 text-[clamp(3rem,10vw,6rem)] text-white">{d.title}</h1>
      <Leaderboard locale={locale} boards={{ daily: daily ?? [], trivia: trivia ?? [], predict: predict ?? [], doomsday: doomsday ?? [], mystery: mystery ?? [], battle: battle ?? [] }} />
    </div>
  );
}
