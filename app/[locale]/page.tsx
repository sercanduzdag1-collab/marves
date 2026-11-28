import Link from "next/link";
import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { RELEASE } from "@/lib/env";
import { predictionData } from "@/lib/db";
import { Sigil } from "@/components/Sigil";
import { Countdown } from "@/components/Countdown";
import { Bars } from "@/components/Bars";

export const revalidate = 30;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = DICT[locale];
  const data = await predictionData().catch(() => null);
  // The question with the most votes (or the first one) is shown live.
  const hot = data?.questions.slice().sort((a, b) => sum(data.stats.counts[b.id]) - sum(data.stats.counts[a.id]))[0];

  return (
    <>
      <section className="relative grid items-center gap-8 pt-10 pb-6 md:grid-cols-[1.15fr_1fr] md:pt-16">
        <div className="rise relative z-10">
          <p className="eyebrow text-doom">{d.hero.eyebrow}</p>
          <h1 className="display mt-5 text-[clamp(3.6rem,13vw,9.5rem)]">
            <span className="block">{d.hero.title[0]}</span>
            <span className="block text-doom glow">{d.hero.title[1]}</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-soft sm:text-lg">{d.hero.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/predict`} className="btn btn-doom">{d.hero.predict}</Link>
            <Link href={`/${locale}/play`} className="btn btn-ghost">{d.hero.play}</Link>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-24 top-0 -z-0 opacity-40 md:static md:mx-auto md:opacity-100">
          <Sigil size={460} className="h-auto w-[22rem] md:w-full md:max-w-[460px]" />
        </div>
      </section>

      <section className="rise" style={{ animationDelay: "120ms" }}>
        <Countdown to={RELEASE} units={d.units} done={d.released} />
      </section>

      <section className="mt-16 grid gap-4 md:grid-cols-2">
        {([["predict", d.modes.predict, "01"], ["play", d.modes.play, "02"]] as const).map(([slug, [title, text], n]) => (
          <Link key={slug} href={`/${locale}/${slug}`} className="plate sweep group relative overflow-hidden p-7 transition-colors hover:border-doom/50 sm:p-9">
            <span className="display absolute right-6 top-4 text-7xl text-white/[0.04]">{n}</span>
            <p className="eyebrow text-doom">{title}</p>
            <p className="mt-4 max-w-sm text-lg leading-snug text-soft">{text}</p>
            <span className="mt-8 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] transition-transform group-hover:translate-x-1">→</span>
          </Link>
        ))}
      </section>

      {hot && data && (
        <section className="mt-16 grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-center">
          <div>
            <p className="eyebrow text-muted">{d.live.title}</p>
            <h2 className="display mt-4 text-[clamp(2.2rem,6vw,4rem)]">{locale === "tr" ? hot.q_tr : hot.q_en}</h2>
            <p className="mt-4 text-sm text-soft">{d.live.players(data.stats.players)}</p>
            <Link href={`/${locale}/predict`} className="btn btn-doom mt-6">{d.live.cta}</Link>
          </div>
          <div className="plate p-5 sm:p-6"><Bars options={hot.options} counts={data.stats.counts[hot.id] ?? {}} locale={locale} /></div>
        </section>
      )}

      <section className="mt-20">
        <h2 className="display text-4xl sm:text-5xl">{d.how.title}</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {d.how.steps.map(([title, text], i) => (
            <li key={title} className="plate p-6">
              <span className="display text-5xl text-doom glow">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-4 text-lg font-bold">{title}</p>
              <p className="mt-2 text-sm leading-relaxed text-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

const sum = (o?: Record<string, number>) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
