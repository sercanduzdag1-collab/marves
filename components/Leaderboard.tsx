"use client";
import { useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { usePlayer } from "@/lib/player";

/** Three boards behind tabs; the top three on a podium, the rest in a list; your own row lit. */
type Row = { nickname: string; score: number; correct?: number; answered?: number; streak?: number; plays?: number };
type Tab = "daily" | "doomsday" | "mystery" | "trivia" | "battle" | "predict";

export function Leaderboard({ locale, boards }: { locale: Locale; boards: Record<Tab, Row[]> }) {
  const d = DICT[locale].board, g = DICT[locale].game;
  const { player } = usePlayer();
  const [tab, setTab] = useState<Tab>(boards.daily.length ? "daily" : "trivia");
  const rows = boards[tab];
  const me = (n: string) => !!player && n.toLocaleLowerCase(locale) === player.nick.toLocaleLowerCase(locale);
  const total: Partial<Record<Tab, number>> = { doomsday: 10, mystery: 5, battle: 10 };
  const detail = (r: Row) => tab === "trivia" ? `${r.answered} ${d.answers}` : tab === "daily" ? `${r.correct}/5${r.streak && r.streak > 1 ? ` · 🔥${r.streak}` : ""}` : total[tab] ? `${r.correct}/${total[tab]}` : `${r.correct} ${d.answers}`;
  const empty = tab === "predict" ? d.pending : d.empty;
  const tabs: [Tab, string][] = [["daily", d.daily], ["doomsday", "Doomsday"], ["mystery", "Mystery"], ["trivia", d.trivia], ["battle", "Battle"], ["predict", d.predict]];
  const podium = rows.slice(0, 3);
  const order = [1, 0, 2].filter((i) => podium[i]);
  return (
    <div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" aria-label={g.title}>
        {tabs.map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)}
            className={`shrink-0 px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.15em] transition-colors [clip-path:polygon(8px_0,100%_0,calc(100%-8px)_100%,0_100%)] sm:flex-none sm:px-6 ${tab === k ? "btn-gold" : "bg-white/10 text-soft hover:bg-white/15"}`}>{l}</button>
        ))}
      </div>
      {rows.length === 0 ? <p className="plate mt-6 p-6 text-sm text-soft">{empty}</p> : (
        <>
          {/* Podium */}
          <div className="mt-8 grid grid-cols-3 items-end gap-2 sm:gap-4">
            {order.map((i) => {
              const r = podium[i], h = ["h-36 sm:h-44", "h-28 sm:h-36", "h-24 sm:h-28"][i], tone = ["tone-gold", "tone-cyan", "tone-red"][i];
              return (
                <div key={r.nickname} className="rise flex flex-col items-center text-center" style={{ animationDelay: `${i * 90}ms` }}>
                  <span className={`hex grid size-12 place-items-center text-lg font-black sm:size-14 ${tone}`}>{[...r.nickname][0]?.toLocaleUpperCase(locale)}</span>
                  <p className={`mt-2 w-full truncate text-sm font-bold ${me(r.nickname) ? "text-gold" : ""}`}>{r.nickname}</p>
                  <p className="text-xs text-muted">{detail(r)}</p>
                  <div className={`plate mt-2 flex w-full flex-col items-center justify-start pt-3 ${h} ${tone}`}>
                    <span className="display text-4xl sm:text-5xl">{i + 1}</span>
                    <span className="display mt-1 text-lg">{r.score}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {rows.length > 3 && (
            <ol className="plate mt-6 divide-y divide-white/10 p-2 sm:p-3">
              {rows.slice(3).map((r, k) => (
                <li key={r.nickname} className={`flex items-center gap-3 px-3 py-3 ${me(r.nickname) ? "bg-gold/15" : ""}`}>
                  <span className="display tabular w-8 text-xl text-muted">{k + 4}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{r.nickname}{me(r.nickname) && <span className="ml-2 text-[0.65rem] font-bold uppercase text-gold">{d.you}</span>}</span>
                  <span className="tabular text-xs text-muted">{detail(r)}</span>
                  <span className="display tabular w-16 text-right text-xl t-gold">{r.score}</span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}
