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
  const links = [["predict", d.nav.predict], ["daily", d.nav.daily], ["play", d.nav.play], ["leaderboard", d.nav.board]] as const;
  return (
    <>
    <header className="sticky top-0 z-40 border-b border-white/5 bg-bg/70 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href={`/${locale}`} className="flex items-center gap-2.5 text-doom" aria-label={d.brand}>
          <Mark className="size-7" />
          <span className="display text-2xl tracking-[0.08em] text-fg">{d.brand}</span>
        </Link>
        <nav className="ml-auto hidden items-center gap-1 sm:flex">
          {links.map(([slug, label]) => {
            const on = path.startsWith(`/${locale}/${slug}`);
            return <Link key={slug} href={`/${locale}/${slug}`} className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition-colors ${on ? "bg-white/10 text-fg" : "text-soft hover:text-fg"}`}>{label}</Link>;
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:ml-2">
          <Link href={path.replace(/^\/(tr|en)/, `/${other}`) || `/${other}`} className="rounded-full px-2.5 py-2 text-xs font-bold uppercase tracking-widest text-muted hover:text-fg" hrefLang={other}>{other}</Link>
          <PlayerChip locale={locale} />
        </div>
      </div>
    </header>
      {/* Phones: an app-style tab bar at the bottom (outside the header, whose blur would trap it). */}
      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-white/10 bg-[#0b0b0d]/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:hidden">
        {([["", locale === "tr" ? "Ana" : "Home", "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"], ["predict", d.nav.predict, "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 3"], ["daily", d.nav.daily, "M4 7h16M4 7v12a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V7M4 7l1-3h14l1 3M9 12h6M9 16h4"], ["play", d.nav.play, "M7 5v14l12-7z"], ["leaderboard", d.nav.board, "M5 20V10m7 10V4m7 16v-7"]] as const).map(([slug, label, icon]) => {
          const href = slug ? `/${locale}/${slug}` : `/${locale}`;
          const on = slug ? path.startsWith(href) : path === href;
          return (
            <Link key={slug || "home"} href={href} className={`relative flex flex-col items-center gap-1 py-2.5 text-[0.6rem] font-extrabold uppercase tracking-[0.08em] active:scale-95 ${on ? "text-fg" : "text-muted"}`}>
              {on && <span className="absolute inset-x-6 top-0 h-[2px] rounded-full bg-doom shadow-[0_0_12px_var(--doom)]" />}
              <svg viewBox="0 0 24 24" className="size-6" fill={slug === "play" && on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
