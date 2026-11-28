import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { predictionData } from "@/lib/db";
import { siteImages } from "@/lib/images";
import { ModeTiles } from "@/components/ModeTiles";
import { Intro } from "@/components/Intro";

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
        <h1 className="display mb-6 flex items-center gap-3 text-3xl sm:text-5xl"><span className="inline-block h-7 w-2 bg-doom shadow-[2px_2px_0_#000] sm:h-10" />{d.home.choose}</h1>
        <ModeTiles locale={locale} img={{ daily: img.daily, predict: img.predict, play: img.play }} total={data?.questions.length ?? 12} />
      </section>
    </>
  );
}
