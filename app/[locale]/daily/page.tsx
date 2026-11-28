import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { Daily } from "@/components/Daily";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params; return isLocale(locale) ? { title: DICT[locale].daily.title, description: DICT[locale].daily.lead } : {};
}
export default async function DailyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <Daily locale={locale} />;
}
