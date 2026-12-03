import { permanentRedirect } from "next/navigation";

/** The daily set was removed; old links land on the game modes. */
export default async function DailyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  permanentRedirect(`/${locale === "en" ? "en" : "tr"}/play`);
}
