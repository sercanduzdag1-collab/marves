"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { KEY, NICK, usePlayer } from "@/lib/player";

/** Choosing (or recovering) a nickname. After a new one is taken, its recovery code is shown once to keep. */
export function NickDialog({ locale }: { locale: Locale }) {
  const d = DICT[locale].nick;
  const { asking, ask, claim, player, signOut } = usePlayer();
  const [nick, setNick] = useState("");
  const [code, setCode] = useState("");
  const [restore, setRestore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fresh, setFresh] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (asking && !el.open) { el.showModal(); setError(""); setFresh(null); setNick(player?.nick ?? ""); }
    if (!asking && el.open) el.close();
  }, [asking, player]);
  const valid = NICK.test(nick.trim()) && (!restore || KEY.test(code.trim()));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (!valid || busy) return;
    setBusy(true); setError("");
    try {
      const p = await claim(nick, restore ? code.trim() : undefined);
      if (restore) ask(false); else setFresh(p.key);
    } catch (err) {
      const m = err instanceof Error ? err.message : "";
      setError(m === "taken" ? d.taken : m === "banned" ? d.banned : m === "nickname" ? d.invalid : d.error);
    } finally { setBusy(false); }
  }

  return (
    <dialog ref={ref} onClose={() => ask(false)} onClick={(e) => { if (e.target === ref.current) ask(false); }}
      className="m-auto w-[min(92vw,30rem)] bg-transparent p-0 text-fg backdrop:bg-black/75 backdrop:backdrop-blur-sm">
      <div className="plate plate-glow rise p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3 text-doom"><p className="eyebrow">{fresh ? d.code : d.title}</p></div>
        {fresh ? (
          <div>
            <p className="text-sm text-soft">{d.codeHint}</p>
            <div className="mt-4 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-xl border border-line-strong bg-black/40 px-3 py-3 font-mono text-sm text-doom">{fresh}</code>
              <button type="button" className="btn btn-ghost !px-4 !py-3" onClick={() => { navigator.clipboard?.writeText(fresh).then(() => setCopied(true), () => {}); }}>{copied ? d.copied : d.copy}</button>
            </div>
            <button type="button" className="btn btn-doom mt-6 w-full" onClick={() => ask(false)} autoFocus>{d.go}</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-xs text-muted">{d.label}</span>
              <input className="field text-center" value={nick} maxLength={16} autoComplete="off" spellCheck={false} enterKeyHint="go" placeholder={d.placeholder}
                onChange={(e) => setNick(e.target.value.slice(0, 16))} autoFocus />
            </label>
            {restore && (
              <label className="block">
                <span className="mb-2 block text-xs text-muted">{d.code}</span>
                <input className="field font-mono text-sm" value={code} autoComplete="off" spellCheck={false} onChange={(e) => setCode(e.target.value.trim().slice(0, 64))} />
              </label>
            )}
            <p className={`text-xs ${error ? "text-ember" : "text-muted"}`} role={error ? "alert" : undefined}>{error || (nick && !NICK.test(nick.trim()) ? d.invalid : d.hint)}</p>
            <button type="submit" className="btn btn-doom w-full" disabled={!valid || busy}>{busy ? "…" : d.go}</button>
            <button type="button" className="block w-full text-center text-xs text-soft underline-offset-4 hover:text-doom hover:underline" onClick={() => { setRestore(!restore); setError(""); }}>{d.restore}</button>
            <p className="border-t border-line pt-4 text-xs leading-relaxed text-muted">{d.privacy}</p>
            {player && (
              <button type="button" className="block w-full text-center text-xs text-muted hover:text-ember" onClick={() => { if (confirm(d.signOutWarn)) { signOut(); ask(false); } }}>{d.signOut}</button>
            )}
          </form>
        )}
      </div>
    </dialog>
  );
}

/** The player chip in the header: their nickname, or a prompt to choose one. */
export function PlayerChip({ locale }: { locale: Locale }) {
  const d = DICT[locale].nick;
  const { player, ready, ask } = usePlayer();
  if (!ready) return <span className="h-9 w-24" />;
  // With a nickname, the chip opens the player's card; without one, the nickname dialog.
  if (player) return (
    <Link href={`/${locale}/profile`} className="flex max-w-[12rem] items-center gap-2 bg-white/10 py-1 pl-1 pr-3 text-xs font-bold transition-colors hover:bg-white/20 [clip-path:polygon(8px_0,100%_0,calc(100%-8px)_100%,0_100%)]">
      <span className="hex tone-gold grid size-7 shrink-0 place-items-center font-black">{[...player.nick][0]?.toLocaleUpperCase(locale)}</span>
      <span className="truncate">{player.nick}</span>
    </Link>
  );
  return (
    <button type="button" onClick={() => ask(true)} className="btn btn-gold !px-4 !py-2 !text-sm">{d.title}</button>
  );
}
