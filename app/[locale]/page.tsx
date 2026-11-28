import Link from "next/link";
import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { RELEASE } from "@/lib/env";
import { predictionData } from "@/lib/db";
import { Sigil } from "@/components/Sigil";
import { Countdown } from "@/components/Countdown";
import { Bars } from "@/components/Bars";
import { Intro, Ribbon } from "@/components/Intro";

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
      <Intro name={d.brand} tagline={d.tagline} />

      <section className="relative isolate pt-10 pb-10 md:pt-16">
        {/* Backdrop: slow-turning speed lines and a halftone haze behind the emblem. */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden">
          <div className="absolute left-1/2 top-1/2 size-[150vmax] -translate-x-1/2 -translate-y-1/2 opacity-60 [mask-image:radial-gradient(closest-side,#000_20%,transparent)]"><div className="speedlines spin-slow size-full" /></div>
        </div>
        <div className="halftone pointer-events-none absolute inset-x-0 top-0 -z-10 h-full opacity-40 [mask-image:linear-gradient(180deg,#000,transparent_80%)]" />

        <div className="grid items-center gap-6 md:grid-cols-[1.2fr_1fr]">
          <div className="rise relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-doom/50 bg-doom/10 px-3 py-1.5">
              <span className="size-1.5 animate-pulse rounded-full bg-doom shadow-[0_0_10px_var(--doom)]" />
              <span className="eyebrow text-[0.62rem] text-fg">{d.hero.eyebrow}</span>
            </p>
            <h1 className="display mt-6 text-[clamp(4rem,14vw,10.5rem)] !leading-[1.02]">
              <span className="shine block">{d.hero.title[0]}</span>
              <span className="shine-red block [text-shadow:none]">{d.hero.title[1]}</span>
            </h1>
            <p className="redbar mt-7 max-w-md pl-5 text-base leading-relaxed text-soft sm:text-lg">{d.hero.lead}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href={`/${locale}/predict`} className="btn btn-doom">{d.hero.predict} →</Link>
              <Link href={`/${locale}/play`} className="btn btn-ghost">{d.hero.play}</Link>
            </div>
          </div>
          <div className="pointer-events-none absolute -right-28 top-6 -z-10 opacity-30 md:static md:z-0 md:mx-auto md:opacity-100">
            <Sigil size={480} className="h-auto w-[24rem] md:w-full md:max-w-[480px]" />
          </div>
        </div>
      </section>

      <section className="rise relative" style={{ animationDelay: "120ms" }}>
        <Countdown to={RELEASE} units={d.units} done={d.released} />
      </section>

      <div className="relative left-1/2 my-16 w-screen -translate-x-1/2 overflow-hidden py-4"><Ribbon words={d.ribbon} /></div>

      <section className="grid gap-5 md:grid-cols-2">
        {([["predict", d.modes.predict, "01"], ["play", d.modes.play, "02"]] as const).map(([slug, [title, text], n]) => (
          <Link key={slug} href={`/${locale}/${slug}`} className="plate slash sweep group relative overflow-hidden p-7 transition-all duration-300 hover:-translate-y-1 hover:border-doom/60 hover:shadow-[0_30px_80px_-30px_rgba(236,29,36,.6)] sm:p-9">
            <span className="absolute inset-x-0 top-0 h-1 bg-doom" />
            <span className="halftone-red pointer-events-none absolute -right-10 -top-10 size-48 rounded-full opacity-30 transition-opacity group-hover:opacity-70 [mask-image:radial-gradient(closest-side,#000,transparent)]" />
            <span className="display absolute right-6 bottom-2 text-[7rem] leading-none text-white/[0.05] transition-colors group-hover:text-doom/20">{n}</span>
            <p className="eyebrow text-doom">{title}</p>
            <p className="relative mt-4 max-w-sm text-lg leading-snug text-fg/90">{text}</p>
            <span className="mt-10 inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-soft transition-all group-hover:gap-5 group-hover:text-doom">{locale === "tr" ? "Başla" : "Enter"} <span>→</span></span>
          </Link>
        ))}
      </section>

      {hot && data && (
        <section className="mt-20 grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-center">
          <div>
            <p className="eyebrow flex items-center gap-2 text-doom"><span className="size-2 animate-pulse rounded-full bg-doom" />{d.live.title}</p>
            <h2 className="display mt-4 text-[clamp(2.4rem,6.5vw,4.5rem)]">{locale === "tr" ? hot.q_tr : hot.q_en}</h2>
            <p className="mt-4 text-sm text-soft">{d.live.players(data.stats.players)}</p>
            <Link href={`/${locale}/predict`} className="btn btn-doom mt-6">{d.live.cta} →</Link>
          </div>
          <div className="plate slash relative overflow-hidden p-5 sm:p-6">
            <span className="absolute inset-y-0 left-0 w-1 bg-doom" />
            <Bars options={hot.options} counts={data.stats.counts[hot.id] ?? {}} locale={locale} />
          </div>
        </section>
      )}

      <section className="mt-24">
        <h2 className="display redbar pl-5 text-5xl sm:text-6xl">{d.how.title}</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {d.how.steps.map(([title, text], i) => (
            <li key={title} className="plate slash group relative overflow-hidden p-7 transition-transform duration-300 hover:-translate-y-1">
              <span className="halftone pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-60" />
              <span className="display relative text-7xl text-doom">{String(i + 1).padStart(2, "0")}</span>
              <p className="relative mt-4 text-xl font-bold">{title}</p>
              <p className="relative mt-2 text-sm leading-relaxed text-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

const sum = (o?: Record<string, number>) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
