import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { ModeGrid } from "@/components/ModeGrid";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params; return isLocale(locale) ? { title: DICT[locale].game.title, description: DICT[locale].game.lead } : {};
}

/** The four game modes. */
export default async function PlayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const g = DICT[locale].game;
  return (
    <section className="pt-8 pb-10 sm:pt-12">
      <p className="text-xs font-bold uppercase tracking-[0.35em] text-white/50">{DICT[locale].brand}</p>
      <h1 className="mt-2 text-[clamp(2.4rem,8vw,4.2rem)] font-extrabold italic leading-none tracking-tight">{g.title}</h1>
      <p className="mt-3 text-white/65">{g.lead}</p>
      <div className="mt-7"><ModeGrid locale={locale} /></div>
    </section>
  );
}
