"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DICT, type Locale } from "@/lib/i18n";
import { PlayerChip } from "./NickDialog";

export function Header({ locale }: { locale: Locale }) {
  const d = DICT[locale];
  const path = usePathname() ?? "";
  const other = locale === "tr" ? "en" : "tr";
  const links = [["predict", d.nav.predict], ["daily", d.nav.daily], ["play", d.nav.play], ["leaderboard", d.nav.board]] as const;
  return (
    <>
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0d0b0b]/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href={`/${locale}`} className="flex items-center gap-2.5 text-doom" aria-label={d.brand}>
          <span className="display t-gold foil-text text-3xl tracking-[0.04em]">{d.brand}</span>
        </Link>
        <nav className="ml-auto hidden items-center gap-1 sm:flex">
          {links.map(([slug, label]) => {
            const on = path.startsWith(`/${locale}/${slug}`);
            return <Link key={slug} href={`/${locale}/${slug}`} className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition-colors ${on ? "bg-white/10 text-gold" : "text-soft hover:text-fg"}`}>{label}</Link>;
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:ml-2">
          <Link href={path.replace(/^\/(tr|en)/, `/${other}`) || `/${other}`} className="rounded-full px-2.5 py-2 text-xs font-bold uppercase tracking-widest text-muted hover:text-fg" hrefLang={other}>{other}</Link>
          <PlayerChip locale={locale} />
        </div>
      </div>
    </header>
      {/* Phones: an app-style tab bar at the bottom (outside the header, whose blur would trap it). */}
      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t-2 border-doom bg-[#0d0b0b]/94 shadow-[0_-10px_30px_-10px_rgb(236_29_36/0.5)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:hidden">
        {([["", locale === "tr" ? "Ana" : "Home", "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"], ["predict", d.nav.predict, "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 3"], ["play", d.nav.play, "M7 5v14l12-7z"], ["daily", d.nav.daily, "M4 7h16M4 7v12a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V7M4 7l1-3h14l1 3M9 12h6M9 16h4"], ["leaderboard", d.nav.board, "M5 20V10m7 10V4m7 16v-7"]] as const).map(([slug, label, icon]) => {
          const href = slug ? `/${locale}/${slug}` : `/${locale}`;
          const on = slug ? path.startsWith(href) : path === href;
          // The middle tab is the game's big play button, raised above the bar.
          if (slug === "play") return (
            <Link key={slug} href={href} aria-label={label} className="relative flex flex-col items-center justify-end pb-2 active:scale-95">
              <span className={`hex absolute -top-6 grid size-[4.2rem] place-items-center bg-black p-[3px] ${on ? "drop-shadow-[0_0_14px_rgb(255_209_0/0.8)]" : ""}`}>
                <span className="hex foil grid size-full place-items-center bg-[linear-gradient(180deg,#fff27a,#ffd100_50%,#ffae00)] text-[#120800]">
                  <svg viewBox="0 0 24 24" className="ml-0.5 size-7" fill="currentColor" aria-hidden><path d={icon} /></svg>
                </span>
              </span>
              <span className={`text-[0.6rem] font-extrabold uppercase tracking-[0.08em] ${on ? "text-gold" : "text-soft"}`}>{label}</span>
            </Link>
          );
          return (
            <Link key={slug || "home"} href={href} className={`relative flex flex-col items-center gap-1 py-2.5 text-[0.6rem] font-extrabold uppercase tracking-[0.08em] active:scale-95 ${on ? "text-gold" : "text-soft"}`}>
              {on && <span className="absolute inset-x-5 top-0 h-[3px] bg-gold shadow-[0_0_12px_var(--gold)]" />}
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
