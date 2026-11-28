import Link from "next/link";
import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { RELEASE } from "@/lib/env";
import { predictionData } from "@/lib/db";
import { siteImages } from "@/lib/images";
import { Countdown } from "@/components/Countdown";
import { Bars } from "@/components/Bars";
import { ModeTiles } from "@/components/ModeTiles";
import { Intro } from "@/components/Intro";

export const revalidate = 30;

/** Home: what the site is and how long is left, then the three games, then one live question. Nothing else. */
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = DICT[locale];
  const [img, data] = await Promise.all([siteImages(), predictionData().catch(() => null)]);
  const hot = data?.questions.slice().sort((a, b) => sum(data.stats.counts[b.id]) - sum(data.stats.counts[a.id]))[0];

  return (
    <>
      <Intro name={d.brand} tagline={d.tagline} skip={locale === "tr" ? "Geç" : "Skip"} />
      <section className="red-hero relative left-1/2 isolate w-screen -translate-x-1/2 overflow-hidden border-b-4 border-black">
        <div className="dots-dark pointer-events-none absolute inset-0 -z-10 opacity-50 [mask-image:linear-gradient(115deg,transparent_30%,#000_80%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto] md:py-14">
          <div className="rise">
            <p className="eyebrow text-white/85">{d.hero.eyebrow}</p>
            <h1 className="display ink mt-4 text-[clamp(3rem,9vw,6.5rem)] !leading-[1] text-white">
              {d.hero.title[0]} <span className="text-gold">{d.hero.title[1]}</span>
            </h1>
            <p className="mt-4 max-w-lg text-base font-semibold text-white/90 sm:text-lg">{d.hero.lead}</p>
            <div className="mt-7 max-w-xl"><Countdown to={RELEASE} units={d.units} done={d.released} size="sm" /></div>
          </div>
          {/* Right: the uploaded image, or a still release-date poster. Nothing moves. */}
          <div className="hidden md:block">
            {img.hero ? (
              <div className="relative size-72 rotate-2 overflow-hidden border-[3px] border-black bg-black shadow-[8px_8px_0_#000]">
                {/* eslint-disable-next-line @next/next/no-img-element -- uploaded in the panel; already sized */}
                <img src={img.hero} alt="" className="size-full object-cover" />
              </div>
            ) : (
              <div className="relative w-64 rotate-2 border-[3px] border-black bg-[#0d0d0f] p-6 text-center shadow-[8px_8px_0_#000]">
                <p className="eyebrow text-[0.62rem] text-white/60">{locale === "tr" ? "Vizyon tarihi" : "Release date"}</p>
                <p className="display ink mt-3 text-[7.5rem] leading-[0.8] text-gold">18</p>
                <p className="display mt-2 text-4xl tracking-wide text-white">{locale === "tr" ? "Aralık" : "December"}</p>
                <p className="display mt-1.5 text-xl tracking-[0.3em] text-white/50">2026</p>
                <p className="mt-5 inline-block -rotate-2 border-[3px] border-black bg-doom px-3 py-1 text-xs font-extrabold uppercase tracking-[0.2em] text-white shadow-[3px_3px_0_#000]">{locale === "tr" ? "Sinemalarda" : "In cinemas"}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="display mb-5 flex items-center gap-3 text-2xl sm:text-4xl"><span className="inline-block h-6 w-2 bg-doom shadow-[2px_2px_0_#000] sm:h-8" />{d.home.choose}</h2>
        <ModeTiles locale={locale} img={{ daily: img.daily, predict: img.predict, play: img.play }} total={data?.questions.length ?? 12} />
      </section>

      {hot && data && (
        <section className="mt-12">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 className="display flex items-center gap-3 text-2xl sm:text-4xl"><span className="inline-block h-6 w-2 bg-gold shadow-[2px_2px_0_#000] sm:h-8" />{d.home.community}</h2>
            <Link href={`/${locale}/predict`} className="shrink-0 text-xs font-extrabold uppercase tracking-[0.2em] text-gold hover:underline">{d.home.all} →</Link>
          </div>
          <div className="plate grid gap-5 p-5 sm:p-6 md:grid-cols-[1fr_1.3fr] md:items-center">
            <div>
              <p className="text-xl font-bold leading-snug">{locale === "tr" ? hot.q_tr : hot.q_en}</p>
              <p className="mt-2 text-sm text-soft">{d.live.players(data.stats.players)}</p>
            </div>
            <Bars options={hot.options} counts={data.stats.counts[hot.id] ?? {}} locale={locale} />
          </div>
        </section>
      )}
    </>
  );
}

const sum = (o?: Record<string, number>) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
