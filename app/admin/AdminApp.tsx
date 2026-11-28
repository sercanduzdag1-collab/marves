"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";

export type SB = ReturnType<typeof makeClient>;
const makeClient = () => createClient(SUPABASE_URL, SUPABASE_KEY);
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";
import { Banned, dropOld, ImageField, ImagesTab, MfaGate, StatsTab, TriviaTab } from "./Extra";

/**
 * The panel. Signs in with a Supabase account and calls the admin functions, which check in the database that
 * the account is listed as an admin; this page holds no power of its own.
 */
type Opt = { id: string; tr: string; en: string };
type Q = { id: string | null; position: number; q_tr: string; q_en: string; options: Opt[]; active: boolean; answer: string | null; counts: Record<string, number>; image?: string | null };
type Overview = { state: { lock_at: string; revealed: boolean }; questions: Q[]; players: number; trivia: number };
type PlayerRow = { nickname: string; created_at: string; trivia: number | null; picks: number };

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
  const [tab, setTab] = useState<"questions" | "state" | "trivia" | "images" | "stats" | "players">("stats");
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
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-5xl">Panel</h1>
        <div className="flex items-center gap-3 text-xs text-muted">
          {data && <span>{data.players} oyuncu · {data.trivia} bilgi sorusu · {data.questions.filter((q) => q.answer).length}/{data.questions.filter((q) => q.active).length} doğru cevap seçili</span>}
          <button className="btn btn-ghost !px-4 !py-2" onClick={() => { setError(""); load(); }}>Yenile</button>
          <button className="btn btn-ghost !px-4 !py-2" onClick={() => sb.auth.signOut()}>Çıkış</button>
        </div>
      </div>
      {error && <p className="mb-6 text-ember">{error}</p>}
      {data && (
        <>
          <div className="mb-6 flex flex-wrap gap-2">
            {([["stats", "İstatistik"], ["questions", "Tahmin soruları"], ["state", "Kilit ve sonuçlar"], ["trivia", "Bilgi soruları"], ["images", "Görseller"], ["players", "Oyuncular"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-widest ${tab === k ? "bg-doom text-bg" : "border border-line-strong text-soft"}`}>{l}</button>
            ))}
          </div>
          {tab === "questions" && <Questions data={data} call={call} reload={load} sb={sb} />}
          {tab === "state" && <StateForm data={data} call={call} reload={load} />}
          {tab === "players" && <><Players call={call} /><Banned call={call} /></>}
          {tab === "trivia" && <TriviaTab call={call} sb={sb} />}
          {tab === "images" && <ImagesTab sb={sb} call={call} />}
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
  const blank: Q = { id: null, position: (data.questions.at(-1)?.position ?? 0) + 1, q_tr: "", q_en: "", options: [{ id: "a", tr: "", en: "" }, { id: "b", tr: "", en: "" }], active: true, answer: null, counts: {} };
  return (
    <div className="space-y-5">
      {data.questions.map((q) => <QuestionEditor key={q.id} q={q} call={call} reload={reload} sb={sb} />)}
      {adding ? <QuestionEditor q={blank} call={call} sb={sb} reload={() => { setAdding(false); reload(); }} /> : <button className="btn btn-ghost" onClick={() => setAdding(true)}>+ Yeni soru</button>}
    </div>
  );
}

function QuestionEditor({ q, call, reload, sb }: { q: Q; call: Call; reload: () => void; sb: SB }) {
  const [v, setV] = useState(q), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const total = Object.values(q.counts).reduce((a, b) => a + b, 0);
  const set = (patch: Partial<Q>) => setV((x) => ({ ...x, ...patch }));
  const setOpt = (i: number, patch: Partial<Opt>) => set({ options: v.options.map((o, k) => (k === i ? { ...o, ...patch } : o)) });
  const save = async () => {
    setBusy(true); setMsg("");
    try {
      if (q.id && q.options.some((o) => !v.options.find((x) => x.id === o.id)) && !confirm("Silinen seçenekleri işaretleyen oyuncuların tahminleri de silinecek. Devam edilsin mi?")) return;
      await call("admin_save_question", { qid: v.id, pos: v.position, tr: v.q_tr, en: v.q_en, opts: v.options, is_active: v.active, ...(v.image || q.image ? { img: v.image ?? null } : {}) });
      await dropOld(sb, q.image ?? null, v.image ?? null);
      setMsg("Kaydedildi"); reload();
    } catch (e) { setMsg((e as Error).message === "options" ? "Seçenekler eksik: her seçeneğin Türkçe ve İngilizce metni olmalı (2–8 seçenek)." : (e as Error).message === "text" ? "Soru metni boş olamaz." : (e as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <section className={`plate space-y-3 p-5 ${v.active ? "" : "opacity-60"}`}>
      <div className="flex items-center gap-3">
        <input type="number" className="field !w-20 !py-2 text-center" value={v.position} onChange={(e) => set({ position: Number(e.target.value) })} title="Sıra" />
        <label className="flex items-center gap-2 text-xs text-soft"><input type="checkbox" checked={v.active} onChange={(e) => set({ active: e.target.checked })} /> Yayında</label>
        {q.id && <span className="ml-auto text-xs text-muted">{total} tahmin</span>}
      </div>
      <input className="field !py-2.5" placeholder="Soru (Türkçe)" value={v.q_tr} onChange={(e) => set({ q_tr: e.target.value })} />
      <input className="field !py-2.5" placeholder="Question (English)" value={v.q_en} onChange={(e) => set({ q_en: e.target.value })} />
      <ImageField sb={sb} prefix="questions" value={v.image ?? null} onChange={(image) => set({ image })} />
      <div className="space-y-2">
        {v.options.map((o, i) => (
          <div key={o.id} className="grid grid-cols-[1.5rem_1fr_1fr_auto] items-center gap-2">
            <span className="text-xs font-bold text-muted">{o.id}</span>
            <input className="field !py-2 text-sm" placeholder="Seçenek" value={o.tr} onChange={(e) => setOpt(i, { tr: e.target.value })} />
            <input className="field !py-2 text-sm" placeholder="Option" value={o.en} onChange={(e) => setOpt(i, { en: e.target.value })} />
            <span className="flex items-center gap-2 text-xs text-muted">
              {q.counts[o.id] ?? 0}
              {v.options.length > 2 && <button className="text-ember" onClick={() => set({ options: v.options.filter((_, k) => k !== i) })} aria-label="Seçeneği sil">✕</button>}
            </span>
          </div>
        ))}
        {v.options.length < 8 && <button className="text-xs text-doom" onClick={() => set({ options: [...v.options, { id: nextId(v.options), tr: "", en: "" }] })}>+ Seçenek ekle</button>}
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
        <button className="btn btn-doom !px-5 !py-2.5" onClick={save} disabled={busy}>Kaydet</button>
        {q.id && (
          <>
            <label className="flex items-center gap-2 text-xs text-soft">Doğru cevap:
              <select className="field !w-auto !py-2 text-sm" value={q.answer ?? ""} onChange={async (e) => { try { await call("admin_set_answer", { qid: q.id, option: e.target.value || null }); reload(); } catch (err) { setMsg((err as Error).message); } }}>
                <option value="">—</option>
                {q.options.map((o) => <option key={o.id} value={o.id}>{o.id}: {o.tr}</option>)}
              </select>
            </label>
            <button className="ml-auto text-xs text-ember" onClick={async () => { if (confirm("Soru ve bu soruya yapılan tüm tahminler silinsin mi?")) { await call("admin_delete_question", { qid: q.id }); reload(); } }}>Soruyu sil</button>
          </>
        )}
        {msg && <span className="text-xs text-doom">{msg}</span>}
      </div>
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
        const csv = ["takma_ad,kayit,tahmin,puan", ...rows.map((r) => [`"${r.nickname.replace(/"/g, '""')}"`, r.created_at.slice(0, 10), r.picks, r.trivia ?? 0].join(","))].join("\n");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = "oyuncular.csv"; a.click();
      }}>CSV indir</button>
      <p className="text-xs text-muted">Bir takma adı silmek o oyuncunun tüm skorlarını ve tahminlerini siler; ad yeniden alınabilir hâle gelir.</p>
      {msg && <p className="text-sm text-doom">{msg}</p>}
      <ul className="plate divide-y divide-line">
        {rows.map((r) => (
          <li key={r.nickname} className="flex items-center gap-3 px-5 py-3 text-sm">
            <span className="min-w-0 flex-1 truncate font-semibold">{r.nickname}</span>
            <span className="text-xs text-muted">{r.picks} tahmin · {r.trivia ?? 0} puan · {new Date(r.created_at).toLocaleDateString("tr-TR")}</span>
            <button className="text-xs text-ember" onClick={async () => { if (confirm(`"${r.nickname}" silinsin mi?`)) { await call("admin_delete_player", { nick: r.nickname }); setMsg(`${r.nickname} silindi`); load(); } }}>Sil</button>
          </li>
        ))}
        {rows.length === 0 && <li className="px-5 py-4 text-sm text-muted">Oyuncu yok.</li>}
      </ul>
    </div>
  );
}
