import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DICT, isLocale, type Locale } from "@/lib/i18n";
import { rpc, type Board } from "@/lib/db";

export const revalidate = 15;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params; return isLocale(locale) ? { title: DICT[locale].board.title } : {};
}

export default async function LeaderboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = DICT[locale].board;
  const [trivia, preds] = await Promise.all([rpc<Board>("trivia_top", { n: 50 }).catch(() => []), rpc<Board>("pred_board", { n: 50 }).catch(() => [])]);
  return (
    <div className="pt-12 pb-10">
      <h1 className="display ink rise text-white text-[clamp(3.2rem,11vw,7.5rem)]">{d.title}</h1>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Table title={d.predict} rows={preds} empty={d.pending} unit={d.points} extra={(r) => `${r.correct} ${d.answers}`} locale={locale} />
        <Table title={d.trivia} rows={trivia} empty={d.empty} unit={d.points} extra={(r) => `${r.answered} ${d.answers}`} locale={locale} />
      </div>
    </div>
  );
}

function Table({ title, rows, empty, unit, extra }: { title: string; rows: Board; empty: string; unit: string; extra: (r: Board[number]) => string; locale: Locale }) {
  return (
    <section className="plate p-5 sm:p-7">
      <p className="eyebrow text-doom">{title}</p>
      {rows.length === 0 ? <p className="mt-6 text-sm text-muted">{empty}</p> : (
        <ol className="mt-4 divide-y divide-line">
          {rows.map((r, i) => (
            <li key={r.nickname} className="flex items-center gap-3 py-3">
              <span className={`display tabular w-9 text-2xl ${i === 0 ? "text-gold glow" : i < 3 ? "text-gold" : "text-muted"}`}>{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{r.nickname}</span>
              <span className="tabular text-xs text-muted">{extra(r)}</span>
              <span className="tabular w-20 text-right font-bold">{r.score} <span className="text-[0.65rem] font-normal text-muted">{unit}</span></span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
