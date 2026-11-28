import Link from "next/link";
import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { RELEASE } from "@/lib/env";
import { predictionData } from "@/lib/db";
import { siteImages } from "@/lib/images";
import { Sigil } from "@/components/Sigil";
import { Countdown } from "@/components/Countdown";
import { Bars } from "@/components/Bars";
import { ModeTiles } from "@/components/ModeTiles";

export const revalidate = 30;

/** Home: what the site is and how long is left, then the three games, then one live question. */
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = DICT[locale];
  const [img, data] = await Promise.all([siteImages(), predictionData().catch(() => null)]);
  const hot = data?.questions.slice().sort((a, b) => sum(data.stats.counts[b.id]) - sum(data.stats.counts[a.id]))[0];

  return (
    <>
      {/* Hero: dark stage, red light, the emblem turning slowly behind (or an uploaded image). */}
      <section className="relative left-1/2 isolate w-screen -translate-x-1/2 overflow-hidden border-b border-white/5">
        <div className="pointer-events-none absolute inset-0 -z-10">
          {img.hero ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- uploaded in the panel; already sized */}
              <img src={img.hero} alt="" className="absolute inset-0 size-full object-cover opacity-40" />
              <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/80 to-bg/20" />
            </>
          ) : (
            <div className="absolute -right-40 top-1/2 w-[46rem] -translate-y-1/2 opacity-20 md:right-[-6rem] md:opacity-90"><Sigil size={736} className="h-auto w-full" /></div>
          )}
          <div className="absolute left-[55%] top-1/2 size-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-doom/20 blur-[120px]" />
          <div className="beam" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
        </div>

        <div className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 md:pt-24 md:pb-24">
          <p className="rise inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 backdrop-blur-md">
            <span className="size-1.5 animate-pulse rounded-full bg-doom shadow-[0_0_10px_var(--doom)]" />
            <span className="text-[0.65rem] font-semibold uppercase tracking-[0.28em] text-soft">{d.hero.eyebrow}</span>
          </p>
          <h1 className="display rise mt-6 max-w-4xl text-[clamp(3.4rem,11vw,8.5rem)] !leading-[0.92]" style={{ animationDelay: "80ms" }}>
            <span className="shine block">{d.hero.title[0]}</span>
            <span className="shine-red block">{d.hero.title[1]}</span>
          </h1>
          <p className="rise mt-6 max-w-md text-base leading-relaxed text-soft sm:text-lg" style={{ animationDelay: "160ms" }}>{d.hero.lead}</p>
          <div className="rise mt-10 max-w-2xl" style={{ animationDelay: "240ms" }}>
            <Countdown to={RELEASE} units={d.units} done={d.released} size="sm" />
          </div>
        </div>
      </section>

      <section className="mt-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="display text-[1.9rem] sm:text-5xl">{d.home.choose}</h2>
        </div>
        <ModeTiles locale={locale} img={{ daily: img.daily, predict: img.predict, play: img.play }} total={data?.questions.length ?? 12} />
      </section>

      {hot && data && (
        <section className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="display text-[1.9rem] sm:text-5xl">{d.home.community}</h2>
            <Link href={`/${locale}/predict`} className="shrink-0 text-xs font-semibold uppercase tracking-[0.2em] text-soft transition-colors hover:text-fg">{d.home.all} →</Link>
          </div>
          <div className="plate grid gap-6 p-6 sm:p-8 md:grid-cols-[1fr_1.3fr] md:items-center">
            <div>
              <p className="eyebrow flex items-center gap-2 text-doom"><span className="size-1.5 animate-pulse rounded-full bg-doom" />{d.live.title}</p>
              <p className="mt-3 text-2xl font-bold leading-snug">{locale === "tr" ? hot.q_tr : hot.q_en}</p>
              <p className="mt-3 text-sm text-muted">{d.live.players(data.stats.players)}</p>
            </div>
            <Bars options={hot.options} counts={data.stats.counts[hot.id] ?? {}} locale={locale} />
          </div>
        </section>
      )}
    </>
  );
}

const sum = (o?: Record<string, number>) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
