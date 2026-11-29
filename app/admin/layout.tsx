import type { Metadata } from "next";
import { Barlow_Condensed, Manrope } from "next/font/google";
import "../globals.css";

const display = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["700", "800", "900"], style: ["normal", "italic"], variable: "--font-display" });
const sans = Manrope({ subsets: ["latin", "latin-ext"], weight: ["400", "600", "700"], variable: "--font-sans" });
export const metadata: Metadata = { title: "KEHANET · Panel", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <html lang="tr" className={`${display.variable} ${sans.variable}`}><body><main className="mx-auto max-w-3xl px-4 pt-4 pb-16 sm:pt-10">{children}</main></body></html>;
}
