"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DICT, type Locale } from "@/lib/i18n";
import { Mark } from "./Sigil";
import { PlayerChip } from "./NickDialog";

export function Header({ locale }: { locale: Locale }) {
  const d = DICT[locale];
  const path = usePathname() ?? "";
  const other = locale === "tr" ? "en" : "tr";
  const links = [["predict", d.nav.predict], ["play", d.nav.play], ["leaderboard", d.nav.board]] as const;
  return (
    <header className="sticky top-0 z-40 border-b border-line border-t-2 border-t-doom bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href={`/${locale}`} className="flex items-center gap-2.5 text-doom" aria-label={d.brand}>
          <Mark className="size-7" />
          <span className="display text-2xl tracking-[0.08em] text-fg">{d.brand}</span>
        </Link>
        <nav className="ml-auto hidden items-center gap-1 sm:flex">
          {links.map(([slug, label]) => {
            const on = path.startsWith(`/${locale}/${slug}`);
            return <Link key={slug} href={`/${locale}/${slug}`} className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition-colors ${on ? "bg-doom/10 text-doom" : "text-soft hover:text-fg"}`}>{label}</Link>;
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:ml-2">
          <Link href={path.replace(/^\/(tr|en)/, `/${other}`) || `/${other}`} className="rounded-full px-2.5 py-2 text-xs font-bold uppercase tracking-widest text-muted hover:text-fg" hrefLang={other}>{other}</Link>
          <PlayerChip locale={locale} />
        </div>
      </div>
      {/* Phones: the three sections as a bar under the header. */}
      <nav className="grid grid-cols-3 border-t border-line sm:hidden">
        {links.map(([slug, label]) => {
          const on = path.startsWith(`/${locale}/${slug}`);
          return <Link key={slug} href={`/${locale}/${slug}`} className={`py-2.5 text-center text-[0.68rem] font-bold uppercase tracking-[0.18em] ${on ? "text-doom" : "text-soft"}`}>{label}</Link>;
        })}
      </nav>
    </header>
  );
}
