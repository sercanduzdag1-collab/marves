"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";

export type SB = ReturnType<typeof makeClient>;
const makeClient = () => createClient(SUPABASE_URL, SUPABASE_KEY);
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";
import { Banned, dropOld, FightersTab, ImageField, MfaGate, ModeItemsTab, SharpenBox, StatsTab, TriviaTab } from "./Extra";
import { Area, Chip, Field, Input, SaveBar, Toggle } from "./ui";

/**
 * The panel. Signs in with a Supabase account and calls the admin functions, which check in the database that
 * the account is listed as an admin; this page holds no power of its own.
 */
type Opt = { id: string; tr: string; en: string };
type Q = { id: string | null; position: number; q_tr: string; q_en: string; options: Opt[]; active: boolean; answer: string | null; counts: Record<string, number>; image?: string | null };
type Overview = { state: { lock_at: string; revealed: boolean }; questions: Q[]; players: number; trivia: number };
type PlayerRow = { nickname: string; created_at: string; trivia: number | null; picks: number; doomsday: number | null; mystery: number | null; battle: number | null };

const toLocal = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const nextId = (opts: Opt[]) => "abcdefgh".split("").find((c) => !opts.some((o) => o.id === c)) ?? "h";

export function AdminApp() {
  const sb = useMemo(makeClient, []);
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);
  if (!ready) return null;
  return session ? <Gate sb={sb} key={session.access_token} /> : <Login sb={sb} />;
}

/** After sign-in: is this an admin, and has the second step been done? */
function Gate({ sb }: { sb: SB }) {
  const [state, setState] = useState<"none" | "mfa" | "ok" | null>(null);
  useEffect(() => {
    // Before database update 3 is applied there is no admin_whoami: fall back to the panel, whose own calls still check the admin.
    (sb as unknown as { rpc: (f: string) => Promise<{ data: "none" | "mfa" | "ok" | null; error: unknown }> }).rpc("admin_whoami")
      .then(({ data, error }) => setState(error ? "ok" : data ?? "none"));
  }, [sb]);
  if (!state) return null;
  if (state === "none") return <div className="plate mx-auto mt-20 max-w-sm space-y-4 p-7 text-center"><p>Bu hesap yönetici olarak tanımlı değil.</p><button className="btn btn-ghost" onClick={() => sb.auth.signOut()}>Çıkış</button></div>;
  if (state === "mfa") return <MfaGate sb={sb} />;
  return <Panel sb={sb} />;
}

function Login({ sb }: { sb: SB }) {
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  return (
    <form className="plate mx-auto mt-20 max-w-sm space-y-4 p-7" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setError("");
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setError(
        /not confirmed/i.test(error.message) || error.code === "email_not_confirmed" ? "Bu hesabın e-postası onaylanmamış. Supabase'de kullanıcıyı \"Auto Confirm User\" işaretli olarak yeniden oluşturun."
        : /invalid login|invalid_credentials/i.test(error.message + (error.code ?? "")) ? "E-posta ya da şifre yanlış."
        : /rate|too many/i.test(error.message) ? "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin."
        : "Giriş yapılamadı: " + error.message);
      setBusy(false);
    }}>
      <h1 className="display text-4xl">Panel</h1>
      <input className="field" type="email" autoComplete="username" placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input className="field" type="password" autoComplete="current-password" placeholder="Şifre" value={password} onChange={(e) => setPassword(e.target.value)} required />
      {error && <p className="text-sm text-ember">{error}</p>}
      <button className="btn btn-doom w-full" disabled={busy}>{busy ? "…" : "Giriş"}</button>
    </form>
  );
}

function Panel({ sb }: { sb: SB }) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"questions" | "state" | "trivia" | "mystery" | "battle" | "stats" | "players">("stats");
  const call = useCallback(async <T,>(fn: string, args?: Record<string, unknown>) => {
    const { data, error } = await (sb as unknown as { rpc: (f: string, a?: Record<string, unknown>) => Promise<{ data: T; error: { message: string } | null }> }).rpc(fn, args);
    if (error) throw new Error(error.message);
    return data;
  }, [sb]);
  const load = useCallback(() => call<Overview>("admin_overview").then(setData).catch((e) => setError(e.message === "forbidden" ? "Bu hesap yönetici olarak tanımlı değil." : e.message === "mfa" ? "İki adımlı doğrulama gerekli; çıkış yapıp yeniden girin." : "Yüklenemedi: " + e.message)), [call]);
  useEffect(() => { load(); }, [load]);
  // Signs out after 30 minutes without activity, so a forgotten tab does not stay signed in.
  useEffect(() => {
    let t = window.setTimeout(() => sb.auth.signOut(), 30 * 60_000);
    const reset = () => { window.clearTimeout(t); t = window.setTimeout(() => sb.auth.signOut(), 30 * 60_000); };
    const ev = ["pointerdown", "keydown", "scroll"] as const;
    ev.forEach((e) => addEventListener(e, reset, { passive: true }));
    return () => { window.clearTimeout(t); ev.forEach((e) => removeEventListener(e, reset)); };
  }, [sb]);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="display t-gold text-4xl sm:text-5xl">Panel</h1>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Yenile" className="grid size-11 place-items-center rounded-xl bg-white/10 text-lg" onClick={() => { setError(""); load(); }}>↻</button>
          <button type="button" className="min-h-11 rounded-xl bg-white/10 px-4 text-sm font-semibold" onClick={() => sb.auth.signOut()}>Çıkış</button>
        </div>
      </div>
      {data && <p className="mb-4 text-xs text-muted">{data.players} oyuncu · {data.trivia} soru havuzda · {data.questions.filter((q) => q.answer).length}/{data.questions.filter((q) => q.active).length} doğru cevap seçili</p>}
      {error && <p className="mb-6 text-ember">{error}</p>}
      {data && (
        <>
          {/* Tabs: one scrollable row that stays at the top. */}
          <div className="sticky top-0 z-20 -mx-4 mb-5 overflow-x-auto bg-[#0a0d14]/95 px-4 py-2 backdrop-blur [scrollbar-width:none]">
            <div className="flex w-max gap-1.5">
              {([["stats", "📊 İstatistik"], ["questions", "🔮 Tahmin"], ["state", "🔒 Kilit"], ["trivia", "❓ Soru havuzu"], ["mystery", "🌀 Mystery"], ["battle", "⚔️ Battle"], ["players", "👥 Oyuncular"]] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => setTab(k)} className={`min-h-11 whitespace-nowrap rounded-xl px-4 text-sm font-bold transition-colors ${tab === k ? "bg-gold text-black" : "bg-white/8 text-soft"}`}>{l}</button>
              ))}
            </div>
          </div>
          {tab === "questions" && <Questions data={data} call={call} reload={load} sb={sb} />}
          {tab === "state" && <StateForm data={data} call={call} reload={load} />}
          {tab === "players" && <><Players call={call} /><Banned call={call} /></>}
          {tab === "trivia" && <TriviaTab call={call} sb={sb} />}
          {tab === "mystery" && <ModeItemsTab key="mystery" call={call} mode="mystery" />}
          {tab === "battle" && <FightersTab call={call} sb={sb} />}
          {tab === "stats" && <StatsTab call={call} />}
        </>
      )}
    </div>
  );
}

export type Call = <T>(fn: string, args?: Record<string, unknown>) => Promise<T>;

function StateForm({ data, call, reload }: { data: Overview; call: Call; reload: () => void }) {
  const [lock, setLock] = useState(toLocal(data.state.lock_at)), [msg, setMsg] = useState("");
  const missing = data.questions.filter((q) => q.active && !q.answer).length;
  const save = async (reveal: boolean | null) => {
    try { await call("admin_set_state", { lock: new Date(lock).toISOString(), reveal }); setMsg("Kaydedildi"); reload(); } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <div className="space-y-6">
      <section className="plate space-y-4 p-6">
        <h2 className="text-lg font-bold">Tahminlerin kapanma zamanı</h2>
        <p className="text-sm text-soft">Bu andan sonra kimse tahmin yapamaz ya da değiştiremez (bu cihazın saat diliminde).</p>
        <input type="datetime-local" className="field max-w-xs" value={lock} onChange={(e) => setLock(e.target.value)} />
        <button className="btn btn-doom" onClick={() => save(null)}>Kaydet</button>
      </section>
      <section className="plate space-y-4 p-6">
        <h2 className="text-lg font-bold">Sonuçları açıkla</h2>
        <p className="text-sm text-soft">{data.state.revealed ? "Sonuçlar şu an yayında: doğru cevaplar ve tahmin sıralaması herkese görünüyor." : "Doğru cevapları her sorunun altından seçtikten sonra burada açıkla. Açıklanınca puanlar hesaplanır ve sıralama yayınlanır."}</p>
        {!data.state.revealed && missing > 0 && <p className="text-sm text-gold">{missing} sorunun doğru cevabı henüz seçilmedi; bu sorular puan getirmez.</p>}
        {data.state.revealed
          ? <button className="btn btn-ghost" onClick={() => confirm("Sonuçlar gizlensin mi?") && save(false)}>Sonuçları gizle</button>
          : <button className="btn btn-doom" onClick={() => confirm("Sonuçlar herkese açıklansın mı?") && save(true)}>Sonuçları açıkla</button>}
      </section>
      {msg && <p className="text-sm text-doom">{msg}</p>}
    </div>
  );
}

function Questions({ data, call, reload, sb }: { data: Overview; call: Call; reload: () => void; sb: SB }) {
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const blank: Q = { id: null, position: (data.questions.at(-1)?.position ?? 0) + 1, q_tr: "", q_en: "", options: [{ id: "a", tr: "", en: "" }, { id: "b", tr: "", en: "" }], active: true, answer: null, counts: {} };
  return (
    <div className="space-y-3">
      <button type="button" className="btn btn-gold w-full sm:w-auto" onClick={() => { setAdding(true); setOpen("new"); }}>+ Yeni tahmin sorusu</button>
      {/* Re-saves each question with its own text and options unchanged, so no prediction is touched. */}
      <SharpenBox sb={sb} prefix="questions" done={reload} items={data.questions.filter((q) => q.id && q.image).map((q) => ({ image: q.image!,
        save: (img: string) => call("admin_save_question", { qid: q.id, pos: q.position, tr: q.q_tr, en: q.q_en, opts: q.options, is_active: q.active, img }) }))} />
      {adding && open === "new" && <QuestionEditor q={blank} call={call} sb={sb} open onToggle={() => { setAdding(false); setOpen(null); }} reload={() => { setAdding(false); setOpen(null); reload(); }} />}
      {data.questions.map((q) => <QuestionEditor key={q.id} q={q} call={call} reload={reload} sb={sb} open={open === q.id} onToggle={() => setOpen(open === q.id ? null : q.id)} />)}
    </div>
  );
}

function QuestionEditor({ q, call, reload, sb, open, onToggle }: { q: Q; call: Call; reload: () => void; sb: SB; open: boolean; onToggle: () => void }) {
  const [v, setV] = useState(q), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  // Edits stay in the form until saved; marking the right answer does not reset them.
  const total = Object.values(q.counts).reduce((a, b) => a + b, 0);
  const set = (patch: Partial<Q>) => setV((x) => ({ ...x, ...patch }));
  const setOpt = (i: number, patch: Partial<Opt>) => set({ options: v.options.map((o, k) => (k === i ? { ...o, ...patch } : o)) });
  const save = async () => {
    setBusy(true); setMsg("");
    try {
      if (q.id && q.options.some((o) => !v.options.find((x) => x.id === o.id)) && !confirm("Silinen seçenekleri işaretleyen oyuncuların tahminleri de silinecek. Devam edilsin mi?")) return;
      await call("admin_save_question", { qid: v.id, pos: v.position, tr: v.q_tr, en: v.q_en, opts: v.options, is_active: v.active, ...(v.image || q.image ? { img: v.image ?? null } : {}) });
      await dropOld(sb, q.image ?? null, v.image ?? null);
      setMsg("Kaydedildi ✓"); reload();
    } catch (e) { setMsg((e as Error).message === "options" ? "Her seçeneğe en az bir dilde metin yazın (2–8 seçenek)." : (e as Error).message === "text" ? "Soruyu en az bir dilde yazın." : (e as Error).message); }
    finally { setBusy(false); }
  };
  const setAnswer = async (option: string | null) => {
    try { await call("admin_set_answer", { qid: q.id, option }); reload(); } catch (err) { setMsg((err as Error).message); }
  };
  const answerText = q.options.find((o) => o.id === q.answer)?.tr;

  return (
    <section className={`plate overflow-visible ${open ? "plate-glow" : ""}`}>
      {/* Collapsed: one tap target with the essentials. */}
      <button type="button" onClick={onToggle} className="flex w-full items-start gap-3 p-4 text-left sm:p-5">
        <span className="display grid size-9 shrink-0 place-items-center rounded-lg bg-white/10 text-lg">{q.id ? v.position : "+"}</span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-semibold leading-snug">{q.id ? q.q_tr : "Yeni soru"}</span>
          {q.id && (
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              <Chip tone={q.active ? "bg-ok/20 text-ok" : "bg-white/10 text-muted"}>{q.active ? "Yayında" : "Taslak"}</Chip>
              <Chip>{total} tahmin</Chip>
              {q.image && <Chip>🖼 Fotoğraf</Chip>}
              <Chip tone={q.answer ? "bg-gold/20 text-gold" : "bg-white/10 text-muted"}>{q.answer ? `✓ ${answerText}` : "Cevap yok"}</Chip>
            </span>
          )}
        </span>
        <span className={`mt-1 text-soft transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>

      {open && (
        <div className="space-y-5 border-t border-white/10 px-4 pt-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Toggle on={v.active} onChange={(active) => set({ active })} label="Yayında" />
            <label className="flex items-center gap-2 text-sm text-soft">Sıra
              <Input type="number" inputMode="numeric" className="!w-20 text-center" value={v.position} onChange={(e) => set({ position: Number(e.target.value) })} />
            </label>
          </div>
          <Field label="Soru · Türkçe"><Area value={v.q_tr} onChange={(q_tr) => set({ q_tr })} placeholder="ör. Latveria cadıları sizce kim?" /></Field>
          <Field label="Question · English (boşsa Türkçesi kullanılır)"><Area value={v.q_en} onChange={(q_en) => set({ q_en })} placeholder="e.g. Who are the witches of Latveria?" /></Field>
          <ImageField sb={sb} prefix="questions" value={v.image ?? null} onChange={(image) => set({ image })} />

          <div>
            <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-soft">Seçenekler {q.id && <span className="normal-case tracking-normal text-muted">· doğru cevabı film çıkınca &quot;Doğru&quot; ile işaretle</span>}</p>
            <div className="space-y-3">
              {v.options.map((o, i) => {
                const isAnswer = !!q.id && q.answer === o.id;
                return (
                  <div key={o.id} className={`rounded-xl border p-3 ${isAnswer ? "border-ok bg-ok/10" : "border-white/10 bg-black/25"}`}>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="display grid size-8 place-items-center rounded-md bg-gold text-base text-black">{o.id.toUpperCase()}</span>
                      <span className="text-xs text-muted">{q.counts[o.id] ?? 0} tahmin</span>
                      <span className="ml-auto flex items-center gap-1.5">
                        {q.id && q.options.some((x) => x.id === o.id) && (
                          <button type="button" onClick={() => setAnswer(isAnswer ? null : o.id)} className={`min-h-9 rounded-lg px-3 text-xs font-bold ${isAnswer ? "bg-ok text-black" : "bg-white/10 text-soft"}`}>{isAnswer ? "✓ Doğru" : "Doğru"}</button>
                        )}
                        {v.options.length > 2 && <button type="button" aria-label="Seçeneği sil" onClick={() => set({ options: v.options.filter((_, k) => k !== i) })} className="grid size-9 place-items-center rounded-lg bg-white/10 text-ember">✕</button>}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <Input placeholder="Seçenek (Türkçe)" value={o.tr} onChange={(e) => setOpt(i, { tr: e.target.value })} />
                      <Input placeholder="Option (English) · boşsa Türkçesi kullanılır" value={o.en} onChange={(e) => setOpt(i, { en: e.target.value })} />
                    </div>
                  </div>
                );
              })}
            </div>
            {v.options.length < 8 && (
              <button type="button" onClick={() => set({ options: [...v.options, { id: nextId(v.options), tr: "", en: "" }] })}
                className="mt-3 min-h-12 w-full rounded-xl border border-dashed border-white/25 text-sm font-bold text-soft hover:border-gold hover:text-gold">+ Seçenek ekle</button>
            )}
          </div>

          <SaveBar>
            <button type="button" className="btn btn-gold flex-1 sm:flex-none" onClick={save} disabled={busy}>{busy ? "…" : "Kaydet"}</button>
            <button type="button" className="min-h-11 rounded-lg px-4 text-sm font-semibold text-soft" onClick={() => { setV(q); setMsg(""); onToggle(); }}>Kapat</button>
            {q.id && <button type="button" className="ml-auto min-h-11 rounded-lg px-3 text-sm font-semibold text-ember" onClick={async () => { if (confirm("Soru ve bu soruya yapılan tüm tahminler silinsin mi?")) { await call("admin_delete_question", { qid: q.id }); reload(); } }}>Sil</button>}
            {msg && <p className="w-full text-sm text-gold">{msg}</p>}
          </SaveBar>
        </div>
      )}
    </section>
  );
}

function Players({ call }: { call: Call }) {
  const [q, setQ] = useState(""), [rows, setRows] = useState<PlayerRow[]>([]), [msg, setMsg] = useState("");
  const load = useCallback(() => call<PlayerRow[]>("admin_players", { search: q }).then(setRows).catch((e) => setMsg(e.message)), [call, q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  return (
    <div className="space-y-4">
      <input className="field" placeholder="Takma ad ara" value={q} onChange={(e) => setQ(e.target.value)} />
      <button className="btn btn-ghost !px-4 !py-2" onClick={() => {
        const csv = ["takma_ad,kayit,tahmin,doomsday,mystery,survival,battle", ...rows.map((r) => [`"${r.nickname.replace(/"/g, '""')}"`, r.created_at.slice(0, 10), r.picks, r.doomsday ?? 0, r.mystery ?? 0, r.trivia ?? 0, r.battle ?? 0].join(","))].join("\n");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = "oyuncular.csv"; a.click();
      }}>CSV indir</button>
      <p className="text-xs text-muted">Bir takma adı silmek o oyuncunun tüm skorlarını ve tahminlerini siler; ad yeniden alınabilir hâle gelir.</p>
      {msg && <p className="text-sm text-doom">{msg}</p>}
      <ul className="plate divide-y divide-line">
        {rows.map((r) => (
          <li key={r.nickname} className="flex items-center gap-3 px-5 py-3 text-sm">
            <span className="min-w-0 flex-1 truncate font-semibold">{r.nickname}</span>
            <span className="text-right text-xs text-muted">{r.picks} tahmin · {new Date(r.created_at).toLocaleDateString("tr-TR")}<span className="block">D {r.doomsday ?? "–"} · M {r.mystery ?? "–"} · S {r.trivia ?? "–"} · B {r.battle ?? "–"}</span></span>
            <button className="text-xs text-ember" onClick={async () => { if (confirm(`"${r.nickname}" silinsin mi?`)) { await call("admin_delete_player", { nick: r.nickname }); setMsg(`${r.nickname} silindi`); load(); } }}>Sil</button>
          </li>
        ))}
        {rows.length === 0 && <li className="px-5 py-4 text-sm text-muted">Oyuncu yok.</li>}
      </ul>
    </div>
  );
}
