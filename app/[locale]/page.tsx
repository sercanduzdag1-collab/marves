import Link from "next/link";
import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { RELEASE } from "@/lib/env";
import { predictionData } from "@/lib/db";
import { Sigil } from "@/components/Sigil";
import { Countdown } from "@/components/Countdown";
import { Bars } from "@/components/Bars";
import { Intro, Ribbon } from "@/components/Intro";
import { Burst } from "@/components/Burst";
import { siteImages } from "@/lib/images";

export const revalidate = 30;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = DICT[locale];
  const [img, data] = await Promise.all([siteImages(), predictionData().catch(() => null)]);
  // The question with the most votes (or the first one) is shown live.
  const hot = data?.questions.slice().sort((a, b) => sum(data.stats.counts[b.id]) - sum(data.stats.counts[a.id]))[0];

  return (
    <>
      <Intro name={d.brand} tagline={d.tagline} />

      {/* Hero: a full-bleed red comic splash. */}
      <section className="red-hero relative left-1/2 isolate w-screen -translate-x-1/2 overflow-hidden border-b-4 border-black">
        <div className="dots-dark drift pointer-events-none absolute inset-0 -z-10 opacity-70 [mask-image:linear-gradient(115deg,transparent_25%,#000_75%)]" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 size-[160vmax] -translate-x-1/2 -translate-y-1/2 opacity-40 [mask-image:radial-gradient(closest-side,#000_10%,transparent)]"><div className="speedlines spin-slow size-full" /></div>
        <div className="pointer-events-none absolute -right-24 -top-24 -z-10 size-[34rem] rounded-full opacity-25 dots-yellow [mask-image:radial-gradient(closest-side,#000,transparent)]" />

        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 pt-12 pb-16 sm:px-6 md:grid-cols-[1.25fr_1fr] md:pt-16 md:pb-20">
          <div className="rise relative z-10">
            <p className="inline-flex -rotate-2 items-center gap-2 border-[3px] border-black bg-white px-3 py-1.5 shadow-[4px_4px_0_#000]">
              <span className="size-2 animate-pulse rounded-full bg-doom" />
              <span className="eyebrow text-[0.62rem] text-black">{d.hero.eyebrow}</span>
            </p>
            <h1 className="display mt-7 text-[clamp(4.2rem,15vw,11rem)] !leading-[0.98]">
              {d.hero.title.map((line, l) => (
                <span key={l} className={`ink block ${l ? "text-gold" : "text-white"}`}>
                  {line.split(" ").map((w, k) => <span key={k} className="pop mr-[0.18em] inline-block last:mr-0" style={{ animationDelay: `${0.15 + (l * 2 + k) * 0.14}s` }}>{w}</span>)}
                </span>
              ))}
            </h1>
            <p className="mt-7 max-w-md border-l-4 border-black bg-black/25 py-2 pl-4 pr-3 text-base font-semibold leading-relaxed text-white sm:text-lg">{d.hero.lead}</p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link href={`/${locale}/predict`} className="btn btn-comic">{d.hero.predict} →</Link>
              <Link href={`/${locale}/play`} className="btn btn-paper">{d.hero.play}</Link>
            </div>
          </div>
          <div className="relative hidden md:block">
            <div className="relative mx-auto aspect-square w-full max-w-[460px] rotate-3 border-[4px] border-black bg-[#09090a] shadow-[10px_10px_0_#000]">
              <div className="dots-blue pointer-events-none absolute inset-0 opacity-30" />
              {img.hero ? <img src={img.hero} alt="" className="relative size-full object-cover" /> : <Sigil size={440} className="relative size-full p-6" />}
            </div>
            <Burst text="18.12" sub={locale === "tr" ? "Vizyonda!" : "In cinemas!"} className="burst absolute -left-10 -top-8 size-44" />
            <Burst text={locale === "tr" ? "KİM?" : "WHO?"} color="#fff" className="burst absolute -bottom-10 -right-6 size-36 [animation-delay:-1.2s]" />
          </div>
        </div>
      </section>

      <section className="rise relative -mt-6" style={{ animationDelay: "120ms" }}>
        <Countdown to={RELEASE} units={d.units} done={d.released} />
      </section>

      <div className="relative left-1/2 my-16 w-screen -translate-x-1/2 overflow-hidden py-4"><Ribbon words={d.ribbon} /></div>

      {/* The daily challenge: the reason to come back every day. */}
      <Link href={`/${locale}/daily`} className="panel group relative mb-6 block overflow-hidden bg-gold p-7 text-black transition-transform duration-200 hover:-translate-x-1 hover:-translate-y-1 sm:p-9">
        {img.daily && <img src={img.daily} alt="" className="pointer-events-none absolute inset-0 size-full object-cover opacity-25 mix-blend-multiply" />}
        <span className="dots-dark pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="eyebrow">{d.daily.card}</p>
            <p className="display mt-2 text-5xl sm:text-6xl">{d.daily.title}</p>
            <p className="mt-3 max-w-md font-semibold text-black/75">{d.daily.cardText}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden gap-1.5 sm:flex" aria-hidden>{["bg-ok", "bg-ok", "bg-doom", "bg-ok", "bg-white"].map((c, i) => <span key={i} className={`size-7 border-[3px] border-black ${c}`} />)}</div>
            <span className="btn btn-doom">{d.daily.start} →</span>
          </div>
        </div>
      </Link>

      <section className="grid gap-5 md:grid-cols-2">
        {([["predict", d.modes.predict, "01"], ["play", d.modes.play, "02"]] as const).map(([slug, [title, text], n]) => (
          <Link key={slug} href={`/${locale}/${slug}`} className={`group relative overflow-hidden p-7 transition-transform duration-200 hover:-translate-x-1 hover:-translate-y-1 sm:p-9 ${slug === "predict" ? "bg-doom panel" : "bg-[#141416] panel-red border-black"}`}>
            {img[slug] && <img src={img[slug]!} alt="" className="pointer-events-none absolute inset-0 size-full object-cover opacity-35 mix-blend-luminosity transition-opacity duration-300 group-hover:opacity-55" />}
            <span className={`pointer-events-none absolute inset-0 opacity-40 ${slug === "predict" ? "dots-dark" : "dots-blue opacity-15"}`} />
            
            <span className="display absolute right-6 bottom-2 text-[7rem] leading-none text-black/25 transition-colors group-hover:text-gold">{n}</span>
            <p className="display ink-sm relative text-4xl text-white sm:text-5xl">{title}</p>
            <p className="relative mt-4 max-w-sm text-lg font-semibold leading-snug text-white/90">{text}</p>
            <span className="mt-10 inline-flex items-center gap-3 relative border-[3px] border-black bg-gold px-4 py-2 text-xs font-extrabold uppercase tracking-[0.2em] text-black shadow-[4px_4px_0_#000] transition-all group-hover:gap-5">{locale === "tr" ? "Başla" : "Enter"} <span>→</span></span>
          </Link>
        ))}
      </section>

      {hot && data && (
        <section className="mt-20 grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-center">
          <div>
            <p className="eyebrow flex items-center gap-2 text-doom"><span className="size-2 animate-pulse rounded-full bg-doom" />{d.live.title}</p>
            <h2 className="display mt-4 text-[clamp(2.4rem,6.5vw,4.5rem)]">{locale === "tr" ? hot.q_tr : hot.q_en}</h2>
            <p className="mt-4 text-sm text-soft">{d.live.players(data.stats.players)}</p>
            <Link href={`/${locale}/predict`} className="btn btn-comic mt-6">{d.live.cta} →</Link>
          </div>
          <div className="panel-red relative overflow-hidden bg-[#141416] p-5 sm:p-6">
            <Bars options={hot.options} counts={data.stats.counts[hot.id] ?? {}} locale={locale} />
          </div>
        </section>
      )}

      <section className="mt-24">
        <h2 className="display redbar pl-5 text-5xl sm:text-6xl">{d.how.title}</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {d.how.steps.map(([title, text], i) => (
            <li key={title} className={`group relative overflow-hidden p-7 transition-transform duration-200 hover:-translate-x-1 hover:-translate-y-1 ${i === 1 ? "bg-gold text-black panel" : "bg-[#141416] panel-red"}`}>
              <span className="halftone pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-60" />
              <span className={`display ink-sm relative text-7xl ${i === 1 ? "text-white" : "text-doom"}`}>{String(i + 1).padStart(2, "0")}</span>
              <p className="relative mt-4 text-xl font-bold">{title}</p>
              <p className={`relative mt-2 text-sm leading-relaxed ${i === 1 ? "font-semibold text-black/75" : "text-soft"}`}>{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

const sum = (o?: Record<string, number>) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
