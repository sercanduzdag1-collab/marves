import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { predictionData } from "@/lib/db";
import { siteImages } from "@/lib/images";
import { ModeTiles } from "@/components/ModeTiles";
import { Intro } from "@/components/Intro";
import { HomeBar } from "@/components/HomeBar";

export const revalidate = 30;

/** Home: the games, nothing else. */
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = DICT[locale];
  const [img, data] = await Promise.all([siteImages(), predictionData().catch(() => null)]);

  return (
    <>
      <Intro name={d.brand} tagline={d.tagline} skip={locale === "tr" ? "Geç" : "Skip"} />
      <section className="pt-8 sm:pt-14">
        <HomeBar locale={locale} />
        <h1 className="display ink mb-4 text-3xl text-white sm:text-5xl">{d.home.choose}</h1>
        <ModeTiles locale={locale} img={{ daily: img.daily, predict: img.predict, play: img.play }} total={data?.questions.length ?? 12} />
      </section>
    </>
  );
}
