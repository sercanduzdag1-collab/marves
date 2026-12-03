import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { Arena, type ArenaMode } from "@/components/Arena";

const MODES: ArenaMode[] = ["doomsday", "mystery", "battle"];
const isMode = (m: string): m is ArenaMode => (MODES as string[]).includes(m);
export const generateStaticParams = () => ["tr", "en"].flatMap((locale) => MODES.map((mode) => ({ locale, mode })));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string; mode: string }> }): Promise<Metadata> {
  const { locale, mode } = await params;
  return isLocale(locale) && isMode(mode) ? { title: DICT[locale].game.modes[mode].name, description: DICT[locale].game.modes[mode].desc } : {};
}

/** Doomsday Challenge, Multiverse Mystery and Battle Quiz. A Battle link may carry ?vs= (a match to replay). */
export default async function ModePage({ params, searchParams }: { params: Promise<{ locale: string; mode: string }>; searchParams: Promise<{ vs?: string }> }) {
  const { locale, mode } = await params;
  if (!isLocale(locale) || !isMode(mode)) notFound();
  const { vs } = await searchParams;
  const challenge = mode === "battle" && typeof vs === "string" && /^[0-9a-f-]{36}$/i.test(vs) ? vs : null;
  return <Arena key={challenge ?? mode} locale={locale} mode={mode} vs={challenge} />;
}
