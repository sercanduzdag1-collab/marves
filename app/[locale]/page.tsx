import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { predictionData } from "@/lib/db";
import { DailyRow, PredictBanner } from "@/components/ModeTiles";
import { ModeGrid } from "@/components/ModeGrid";
import { Intro } from "@/components/Intro";
import { HomeBar } from "@/components/HomeBar";

export const revalidate = 30;

/** Home: the Doomsday predictions, the four game modes, then the daily set. */
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = DICT[locale];
  const data = await predictionData().catch(() => null);

  return (
    <>
      <Intro name={d.brand} tagline={d.tagline} skip={locale === "tr" ? "Geç" : "Skip"} />
      <section className="pt-8 pb-6 sm:pt-12">
        <HomeBar locale={locale} />
        <PredictBanner locale={locale} total={data?.questions.length ?? 12} lockAt={data?.state.lock_at ?? null} />
        <h1 className="text-[clamp(2.2rem,7vw,3.6rem)] font-extrabold italic leading-none tracking-tight">{d.game.title}</h1>
        <p className="mt-2 text-white/65">{d.game.lead}</p>
        <div className="mt-6"><ModeGrid locale={locale} /></div>
        <div className="mt-8"><DailyRow locale={locale} /></div>
      </section>
    </>
  );
}
