import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Barlow_Condensed, Manrope } from "next/font/google";
import { DICT, isLocale, LOCALES } from "@/lib/i18n";
import { SITE_URL } from "@/lib/env";
import { PlayerProvider } from "@/lib/player";
import { Header } from "@/components/Header";
import { NickDialog } from "@/components/NickDialog";
import "../globals.css";

const display = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["700", "800", "900"], style: ["normal", "italic"], variable: "--font-display" });
const sans = Manrope({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700", "800"], variable: "--font-sans" });

export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: "#09090a", viewportFit: "cover", width: "device-width", initialScale: 1 };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = DICT[locale];
  const title = locale === "tr" ? "KEHANET · Doomsday tahmin ve bilgi oyunu" : "KEHANET · The Doomsday prediction and trivia game";
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: "%s · KEHANET" },
    description: d.hero.lead,
    alternates: { languages: { tr: "/tr", en: "/en" } },
    openGraph: { title, description: d.hero.lead, siteName: "KEHANET", locale: locale === "tr" ? "tr_TR" : "en_US", type: "website" },
    twitter: { card: "summary_large_image" },
    appleWebApp: { capable: true, title: "KEHANET", statusBarStyle: "black-translucent" },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = DICT[locale];
  return (
    <html lang={locale} className={`${display.variable} ${sans.variable}`}>
      <body>
        <PlayerProvider>
          <Header locale={locale} />
          <main className="mx-auto min-h-[70vh] max-w-6xl px-4 pb-24 sm:px-6 sm:pb-0">{children}</main>
          <footer className="mx-auto mt-24 max-w-6xl border-t border-line px-4 py-10 text-xs leading-relaxed text-muted sm:px-6">
            <p className="max-w-3xl">{d.footer.disclaimer}</p>
            <p className="mt-2 max-w-3xl">{d.footer.privacy}</p>
          </footer>
          <NickDialog locale={locale} />
        </PlayerProvider>
      </body>
    </html>
  );
}
