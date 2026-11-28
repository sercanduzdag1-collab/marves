import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DICT, isLocale } from "@/lib/i18n";
import { predictionData } from "@/lib/db";
import { Predictions } from "@/components/Predictions";

export const revalidate = 15;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params; return isLocale(locale) ? { title: DICT[locale].predict.title, description: DICT[locale].predict.lead } : {};
}

export default async function PredictPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const data = await predictionData();
  return <Predictions locale={locale} questions={data.questions} state={data.state} stats={data.stats} />;
}
