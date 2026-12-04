"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SUPABASE_URL } from "@/lib/env";
import { GOOD, photoSize, preparePhoto } from "./photo";
import type { Call, SB } from "./AdminApp";
import { Area, Chip, Field, Input, SaveBar, Seg, Toggle } from "./ui";
import { CATEGORIES as CATS } from "@/lib/categories";

/* ── Two-step sign-in: an authenticator app code on top of the password ───────────────────────────────────────── */
export function MfaGate({ sb }: { sb: SB }) {
  const [factor, setFactor] = useState<string | null>(null);
  const [qr, setQr] = useState<{ svg: string; secret: string } | null>(null);
  const [code, setCode] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => {
    (async () => {
      const { data } = await sb.auth.mfa.listFactors();
      const verified = data?.totp?.find((f) => f.status === "verified");
      if (verified) { setFactor(verified.id); setReady(true); return; }
      // Leftovers from an unfinished setup are removed, then a fresh code is made.
      for (const f of data?.all ?? []) if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id });
      const { data: e, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `MARVES panel ${Date.now()}` });
      if (error || !e) { setError("Kurulum başlatılamadı: " + (error?.message ?? "")); setReady(true); return; }
      setFactor(e.id); setQr({ svg: e.totp.qr_code, secret: e.totp.secret }); setReady(true);
    })();
  }, [sb]);
  async function verify(ev: React.FormEvent) {
    ev.preventDefault(); if (!factor || busy) return;
    setBusy(true); setError("");
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor, code: code.trim() });
    if (error) { setError("Kod doğrulanamadı. Uygulamadaki güncel 6 haneli kodu girin."); setBusy(false); return; }
    location.reload();
  }
  if (!ready) return null;
  return (
    <form onSubmit={verify} className="plate mx-auto mt-16 max-w-md space-y-4 p-7">
      <h1 className="display text-4xl">İki adımlı doğrulama</h1>
      {qr ? (
        <>
          <p className="text-sm text-soft">Telefonunda bir doğrulama uygulaması aç (Google Authenticator, Microsoft Authenticator, 1Password…), bu kareyi okut ve uygulamanın gösterdiği 6 haneli kodu aşağıya yaz. Bu kurulum bir kez yapılır.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- a data: SVG made by Supabase */}
          <img src={qr.svg} alt="Doğrulama uygulaması için kare kod" className="mx-auto size-52 rounded bg-white p-2" />
          <p className="text-center text-xs text-muted">Kareyi okutamazsan bu anahtarı elle gir: <code className="select-all break-all text-fg">{qr.secret}</code></p>
        </>
      ) : <p className="text-sm text-soft">Doğrulama uygulamandaki MARVES panel kodunu gir (daha önce eklediysen adı KEHANET panel olabilir).</p>}
      <input className="field text-center font-mono text-2xl tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoFocus />
      {error && <p className="text-sm text-ember">{error}</p>}
      <button className="btn btn-doom w-full" disabled={busy || code.length !== 6}>{busy ? "…" : "Doğrula"}</button>
      <button type="button" className="block w-full text-center text-xs text-muted hover:text-fg" onClick={() => sb.auth.signOut()}>Çıkış</button>
    </form>
  );
}

/* ── Statistics ──────────────────────────────────────────────────────────────────────────────────────────────── */
type ModeKey = "doomsday" | "mystery" | "survival" | "battle";
type Day = { day: string; players: number; picks: number } & Record<ModeKey, number>;
type ModeStat = { players: number; plays: number; avg: number; top: number; accuracy: number | null; streak: number };
type Stats = { days: Day[]; players: number; predictors: number; picks: number; modes: Partial<Record<ModeKey, ModeStat>> };
const MODE_INFO: [ModeKey, string, string][] = [["doomsday", "Doomsday Challenge", "#ef3b3b"], ["mystery", "Multiverse Mystery", "#9b6bff"], ["survival", "Survival Mode", "#3d8bff"], ["battle", "Battle Quiz", "#f0b429"]];
const SERIES = [["players", "Yeni oyuncu", "#e8e2d6"], ...MODE_INFO.map(([k, l, c]) => [k, l, c]), ["picks", "Tahmin işareti", "#2fbf6b"]] as [keyof Day & string, string, string][];

export function StatsTab({ call }: { call: Call }) {
  const [s, setS] = useState<Stats | null>(null), [err, setErr] = useState(""), [series, setSeries] = useState<string>("players");
  useEffect(() => { call<Stats>("admin_stats").then(setS).catch((e) => setErr(e.message)); }, [call]);
  if (err) return <p className="text-ember">{err}</p>;
  if (!s) return <p className="text-muted">…</p>;
  const [key, label, color] = SERIES.find((x) => x[0] === series)!;
  const val = (d: Day) => Number(d[key] ?? 0);
  const max = Math.max(1, ...s.days.map(val));
  const total = s.days.reduce((a, d) => a + val(d), 0);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        {([["Toplam oyuncu", s.players], ["Tahmin yapan", s.predictors], ["Tahmin işareti", s.picks]] as const).map(([l, v]) => (
          <div key={l} className="g-panel p-4"><p className="text-3xl font-extrabold tabular-nums">{v}</p><p className="mt-1 text-xs text-muted">{l}</p></div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {MODE_INFO.map(([k, name, c]) => {
          const m = s.modes[k];
          const rows: [string, string | number][] = [["Oyuncu", m?.players ?? 0], ["Oynanan maç", m?.plays ?? 0], ["Rekor", m?.top ?? 0], ["Ortalama en iyi", m?.avg ?? 0],
            ["İsabet", m?.accuracy != null ? `%${m.accuracy}` : "—"], ["En uzun seri", m?.streak ?? 0]];
          return (
            <section key={k} className="g-panel p-4" style={{ boxShadow: `inset 0 0 0 1px ${c}66` }}>
              <p className="flex items-center gap-2 font-bold"><span className="h-4 w-1 rounded-full" style={{ background: c }} />{name}</p>
              <dl className="mt-3 grid grid-cols-3 gap-2">
                {rows.map(([l, v]) => <div key={l} className="rounded-lg bg-white/[0.04] px-2.5 py-2"><dt className="text-[0.65rem] text-muted">{l}</dt><dd className="text-lg font-extrabold tabular-nums">{v}</dd></div>)}
              </dl>
            </section>
          );
        })}
      </div>
      <section className="g-panel p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {SERIES.map(([k, l, c]) => (
            <button key={k} onClick={() => setSeries(k)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${series === k ? "text-black" : "border-line-strong text-soft"}`} style={series === k ? { background: c, borderColor: c } : undefined}>{l}</button>
          ))}
          <span className="ml-auto text-xs text-muted">Son 30 gün: <b className="text-fg">{total}</b></span>
        </div>
        <svg viewBox="0 0 300 120" className="h-48 w-full" role="img" aria-label={`${label}, son 30 gün`}>
          {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1="0" x2="300" y1={110 - f * 100} y2={110 - f * 100} stroke="rgb(255 255 255 / .07)" />)}
          {s.days.map((d, i) => {
            const h = (val(d) / max) * 100;
            return <rect key={d.day} x={i * 10 + 1.5} y={110 - h} width="7" height={Math.max(h, 0.5)} fill={color} rx="1"><title>{`${d.day}: ${val(d)}`}</title></rect>;
          })}
          <text x="0" y="119" fill="#77716b" fontSize="6">{s.days[0]?.day.slice(5)}</text>
          <text x="300" y="119" fill="#77716b" fontSize="6" textAnchor="end">bugün</text>
          <text x="300" y="8" fill="#77716b" fontSize="6" textAnchor="end">en çok {max}</text>
        </svg>
      </section>
      <p className="text-xs text-muted">Yalnızca toplam sayılar tutulur; kimin ne zaman oynadığı kaydedilmez. Doomsday, Mystery ve Battle maç sayımları bu güncellemeyle başladı; oyuncu, rekor ve isabet sayıları modların açıldığı günden beri tutuluyor.</p>
    </div>
  );
}

/* ── Multiverse Mystery and Battle Quiz content ─────────────────────────────────────────────────────────────── */
type MItem = { id: number | null; answer: number; active: boolean; asked: number; right: number;
  data: { kind?: string; q_tr?: string; q_en?: string; clues_tr?: string[]; clues_en?: string[]; opts_tr: string[]; opts_en: string[] } };
const KINDS: [string, string][] = [["char", "Karakter"], ["film", "Film"], ["event", "Olay"], ["place", "Yer"]];
const mpct = (q: MItem) => (q.asked ? Math.round((q.right / q.asked) * 100) : null);

export function ModeItemsTab({ call, mode }: { call: Call; mode: "mystery" | "battle" }) {
  const [rows, setRows] = useState<MItem[]>([]), [msg, setMsg] = useState(""), [search, setSearch] = useState(""), [sort, setSort] = useState<"id" | "hard" | "easy">("id"), [editing, setEditing] = useState<number | "new" | null>(null);
  const load = useCallback(() => call<MItem[]>("admin_mode_items", { m: mode }).then(setRows).catch((e) => setMsg(e.message)), [call, mode]);
  useEffect(() => { load(); setEditing(null); }, [load]);
  const text = (r: MItem) => mode === "mystery" ? (r.data.clues_tr ?? []).join(" ") : r.data.q_tr ?? "";
  const shown = useMemo(() => {
    const q = search.toLocaleLowerCase("tr");
    const list = rows.filter((r) => !q || (text(r) + " " + r.data.opts_tr.join(" ")).toLocaleLowerCase("tr").includes(q));
    if (sort === "id") return list;
    return [...list].sort((a, b) => ((mpct(a) ?? 50) - (mpct(b) ?? 50)) * (sort === "hard" ? 1 : -1));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- text depends only on mode
  }, [rows, search, sort, mode]);
  const blank: MItem = mode === "mystery"
    ? { id: null, answer: 0, active: true, asked: 0, right: 0, data: { kind: "char", clues_tr: ["", "", "", ""], clues_en: ["", "", "", ""], opts_tr: ["", "", "", ""], opts_en: ["", "", "", ""] } }
    : { id: null, answer: 0, active: true, asked: 0, right: 0, data: { q_tr: "", q_en: "", opts_tr: ["", ""], opts_en: ["", ""] } };
  const done = () => { setEditing(null); load(); };
  return (
    <div className="space-y-3">
      <button type="button" className="btn btn-gold w-full sm:w-auto" onClick={() => setEditing("new")}>+ {mode === "mystery" ? "Yeni gizem" : "Yeni Battle turu"}</button>
      <Input type="search" placeholder="🔎 Ara" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Seg value={sort} onChange={setSort} options={[["id", "Sıraya göre"], ["hard", "En az bilinen"], ["easy", "En çok bilinen"]]} />
      <p className="text-xs text-muted">{rows.filter((r) => r.active).length} yayında / {rows.length}. {mode === "mystery" ? "Her maçta 5 gizem rastgele seçilir." : "Her maçta 10 tur rastgele seçilir."} Yüzde, kaç kez doğru bilindiğini gösterir.</p>
      {msg && <p className="text-sm text-doom">{msg}</p>}
      {editing === "new" && <ModeItemEditor q={blank} mode={mode} call={call} done={done} />}
      <ul className="space-y-2">
        {shown.map((r) => editing === r.id ? <li key={r.id}><ModeItemEditor q={r} mode={mode} call={call} done={done} /></li> : (
          <li key={r.id}>
            <button type="button" onClick={() => setEditing(r.id)} className={`g-panel flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-white/5 ${r.active ? "" : "opacity-50"}`}>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-semibold leading-snug">{mode === "mystery" ? r.data.clues_tr?.[0] : r.data.q_tr}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {mode === "mystery" && <Chip>{KINDS.find((k) => k[0] === r.data.kind)?.[1] ?? r.data.kind}</Chip>}
                  {!r.active && <Chip>Taslak</Chip>}
                  <span className="text-xs text-muted">✓ {r.data.opts_tr[r.answer]}{mode === "battle" && <> · ✗ {r.data.opts_tr[1 - r.answer]}</>}</span>
                </span>
              </span>
              <span className="w-14 shrink-0 text-right text-xs">
                {mpct(r) === null ? <span className="text-muted">—</span> : <><b className="text-base">%{mpct(r)}</b>
                  <span className="mt-1 block h-1 overflow-hidden rounded bg-white/10"><span className="block h-full bg-ok" style={{ width: `${mpct(r)}%` }} /></span>
                  <span className="text-muted">{r.asked} kez</span></>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ModeItemEditor({ q, mode, call, done }: { q: MItem; mode: "mystery" | "battle"; call: Call; done: () => void }) {
  const [v, setV] = useState(q), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const setData = (p: Partial<MItem["data"]>) => setV((x) => ({ ...x, data: { ...x.data, ...p } }));
  const setAt = (k: "opts_tr" | "opts_en" | "clues_tr" | "clues_en", i: number, t: string) => setData({ [k]: (v.data[k] ?? []).map((o, n) => (n === i ? t : o)) });
  const n = mode === "mystery" ? 4 : 2;
  async function save() {
    setBusy(true); setMsg("");
    try { await call("admin_mode_item_save", { iid: v.id, m: mode, d: v.data, ans: v.answer, is_active: v.active }); done(); }
    catch (e) { setMsg((e as Error).message === "item" ? (mode === "mystery" ? "Eksik alan var: dört ipucu ve dört cevabın her biri en az bir dilde yazılmalı." : "Eksik alan var: soru ve iki taraf en az bir dilde yazılmalı.") : (e as Error).message); }
    finally { setBusy(false); }
  }
  return (
    <section className="g-panel space-y-5 px-4 pt-4 sm:px-5" style={{ boxShadow: `inset 0 0 0 1px ${mode === "mystery" ? "#9b6bff" : "#f0b429"}` }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold">{q.id ? `#${q.id}` : mode === "mystery" ? "Yeni gizem" : "Yeni Battle turu"}</p>
        <Toggle on={v.active} onChange={(active) => setV((x) => ({ ...x, active }))} label="Yayında" />
      </div>
      {mode === "mystery" ? (
        <>
          <Field label="Tür"><Seg value={v.data.kind ?? "char"} onChange={(kind) => setData({ kind })} options={KINDS} /></Field>
          <div>
            <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-soft">İpuçları · en belirsizden en açığa</p>
            <div className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl border border-white/10 bg-black/25 p-3">
                  <p className="mb-2 text-xs font-bold text-soft">İpucu {i + 1} · {["400", "300", "200", "100"][i]} puan</p>
                  <div className="space-y-2">
                    <Input placeholder={`İpucu ${i + 1} (Türkçe)`} value={v.data.clues_tr?.[i] ?? ""} onChange={(e) => setAt("clues_tr", i, e.target.value)} />
                    <Input placeholder={`Clue ${i + 1} (English) · boşsa Türkçesi`} value={v.data.clues_en?.[i] ?? ""} onChange={(e) => setAt("clues_en", i, e.target.value)} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <Field label="Soru · Türkçe"><Area value={v.data.q_tr ?? ""} onChange={(q_tr) => setData({ q_tr })} placeholder="ör. Hangisi daha önce vizyona girdi?" /></Field>
          <Field label="Question · English (boşsa Türkçesi kullanılır)"><Area value={v.data.q_en ?? ""} onChange={(q_en) => setData({ q_en })} placeholder="e.g. Which was released first?" /></Field>
        </>
      )}
      <div>
        <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-soft">{mode === "mystery" ? "Cevaplar" : "Taraflar"} · doğru olanı &quot;Doğru&quot; ile işaretle</p>
        <div className="space-y-3">
          {Array.from({ length: n }, (_, i) => {
            const ok = v.answer === i;
            return (
              <div key={i} className={`rounded-xl border p-3 ${ok ? "border-ok bg-ok/10" : "border-white/10 bg-black/25"}`}>
                <div className="mb-2 flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-md bg-white/10 text-sm font-black">{"ABCD"[i]}</span>
                  <button type="button" onClick={() => setV((x) => ({ ...x, answer: i }))} className={`ml-auto min-h-9 rounded-lg px-3 text-xs font-bold ${ok ? "bg-ok text-black" : "bg-white/10 text-soft"}`}>{ok ? "✓ Doğru cevap" : "Doğru"}</button>
                </div>
                <div className="space-y-2">
                  <Input placeholder={`${i + 1}. (Türkçe)`} value={v.data.opts_tr[i] ?? ""} onChange={(e) => setAt("opts_tr", i, e.target.value)} />
                  <Input placeholder={`${i + 1}. (English) · boşsa Türkçesi`} value={v.data.opts_en[i] ?? ""} onChange={(e) => setAt("opts_en", i, e.target.value)} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted">Sıra oyunda her seferinde karıştırılır.</p>
      </div>
      <SaveBar>
        <button type="button" className="btn btn-gold flex-1 sm:flex-none" onClick={save} disabled={busy}>{busy ? "…" : "Kaydet"}</button>
        <button type="button" className="min-h-11 rounded-lg px-4 text-sm font-semibold text-soft" onClick={done}>Kapat</button>
        {msg && <p className="w-full text-sm text-ember">{msg}</p>}
      </SaveBar>
    </section>
  );
}

/* ── Trivia questions ────────────────────────────────────────────────────────────────────────────────────────── */
type TQ = { id: number | null; diff: number; q_tr: string; q_en: string; opts_tr: string[]; opts_en: string[]; answer: number; active: boolean; asked: number; right: number; image: string | null; category?: string | null; fact_tr?: string | null; fact_en?: string | null };
const pct = (q: TQ) => (q.asked ? Math.round((q.right / q.asked) * 100) : null);

export function TriviaTab({ call, sb }: { call: Call; sb: SB }) {
  const [rows, setRows] = useState<TQ[]>([]), [msg, setMsg] = useState(""), [search, setSearch] = useState(""), [sort, setSort] = useState<"id" | "hard" | "easy">("id"), [editing, setEditing] = useState<number | "new" | null>(null);
  const load = useCallback(() => call<TQ[]>("admin_trivia_list").then(setRows).catch((e) => setMsg(e.message)), [call]);
  useEffect(() => { load(); }, [load]);
  const shown = useMemo(() => {
    const q = search.toLocaleLowerCase("tr");
    const list = rows.filter((r) => !q || (r.q_tr + " " + r.q_en + " " + r.opts_tr.join(" ")).toLocaleLowerCase("tr").includes(q));
    if (sort === "id") return list;
    return [...list].sort((a, b) => ((pct(a) ?? 50) - (pct(b) ?? 50)) * (sort === "hard" ? 1 : -1));
  }, [rows, search, sort]);
  const blank: TQ = { id: null, diff: 2, q_tr: "", q_en: "", opts_tr: ["", "", "", ""], opts_en: ["", "", "", ""], answer: 0, active: true, asked: 0, right: 0, image: null };
  return (
    <div className="space-y-3">
      <button type="button" className="btn btn-gold w-full sm:w-auto" onClick={() => setEditing("new")}>+ Yeni soru</button>
      <Input type="search" placeholder="🔎 Soru ara" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Seg value={sort} onChange={setSort} options={[["id", "Sıraya göre"], ["hard", "En az bilinen"], ["easy", "En çok bilinen"]]} />
      <p className="text-xs text-muted">{rows.filter((r) => r.active).length} yayında / {rows.length} soru. Doomsday Challenge ve Survival Mode bu havuzdan sorar. Yüzde, sorunun kaç kez doğru bilindiğini gösterir.</p>
      {msg && <p className="text-sm text-doom">{msg}</p>}
      {editing === "new" && <TriviaEditor q={blank} call={call} sb={sb} done={() => { setEditing(null); load(); }} />}
      <ul className="space-y-2">
        {shown.map((r) => editing === r.id ? <li key={r.id}><TriviaEditor q={r} call={call} sb={sb} done={() => { setEditing(null); load(); }} /></li> : (
          <li key={r.id}>
            <button type="button" onClick={() => setEditing(r.id)} className={`plate flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-white/5 ${r.active ? "" : "opacity-50"}`}>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-semibold leading-snug">{r.q_tr}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {r.category && CATS[r.category] && <Chip>{CATS[r.category][0]}</Chip>}
                  {r.image && <Chip>🖼</Chip>}
                  {!r.active && <Chip>Taslak</Chip>}
                  <span className="text-xs text-muted">✓ {r.opts_tr[r.answer]}</span>
                </span>
              </span>
              <span className="w-14 shrink-0 text-right text-xs">
                {pct(r) === null ? <span className="text-muted">—</span> : <><b className="text-base">%{pct(r)}</b>
                  <span className="mt-1 block h-1 overflow-hidden rounded bg-white/10"><span className="block h-full bg-ok" style={{ width: `${pct(r)}%` }} /></span>
                  <span className="text-muted">{r.asked} kez</span></>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TriviaEditor({ q, call, sb, done }: { q: TQ; call: Call; sb: SB; done: () => void }) {
  const [v, setV] = useState(q), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const set = (p: Partial<TQ>) => setV((x) => ({ ...x, ...p }));
  const setOpt = (lang: "opts_tr" | "opts_en", i: number, text: string) => set({ [lang]: v[lang].map((o, k) => (k === i ? text : o)) } as Partial<TQ>);
  async function save() {
    setBusy(true); setMsg("");
    try { await call("admin_trivia_save", { qid: v.id, d: 2, tr: v.q_tr, en: v.q_en, otr: v.opts_tr, oen: v.opts_en, ans: v.answer, is_active: v.active, ...(v.image || q.image ? { img: v.image ?? null } : {}),
      ...(v.category || q.category || v.fact_tr || q.fact_tr || v.fact_en || q.fact_en ? { cat: v.category || null, ftr: v.fact_tr ?? null, fen: v.fact_en ?? null } : {}) }); await dropOld(sb, q.image, v.image); done(); }
    catch (e) { setMsg((e as Error).message === "trivia" ? "Eksik alan var: soru ve her seçenek en az bir dilde yazılmalı." : (e as Error).message === "image" ? "Fotoğraf adresi geçersiz; yeniden yükleyin." : (e as Error).message === "category" ? "Geçersiz kategori." : (e as Error).message); }
    finally { setBusy(false); }
  }
  return (
    <section className="plate plate-glow space-y-5 px-4 pt-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold">{q.id ? `Soru #${q.id}` : "Yeni bilgi sorusu"}</p>
        <Toggle on={v.active} onChange={(active) => set({ active })} label="Yayında" />
      </div>
      <Field label="Kategori"><Seg value={v.category ?? ""} onChange={(c) => set({ category: c || null })} options={[["", "Yok"], ...Object.entries(CATS).map(([k, [tr]]) => [k, tr] as [string, string])]} /></Field>
      <Field label="Soru · Türkçe"><Area value={v.q_tr} onChange={(q_tr) => set({ q_tr })} placeholder="ör. Thor'un çekicinin adı nedir?" /></Field>
      <Field label="Question · English (boşsa Türkçesi kullanılır)"><Area value={v.q_en} onChange={(q_en) => set({ q_en })} placeholder="e.g. What is Thor's hammer called?" /></Field>
      <ImageField sb={sb} prefix="trivia" value={v.image} onChange={(image) => set({ image })} />
      <div>
        <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-soft">Seçenekler · doğru olanı &quot;Doğru&quot; ile işaretle</p>
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => {
            const ok = v.answer === i;
            return (
              <div key={i} className={`rounded-xl border p-3 ${ok ? "border-ok bg-ok/10" : "border-white/10 bg-black/25"}`}>
                <div className="mb-2 flex items-center gap-2">
                  <span className="display grid size-8 place-items-center rounded-md bg-gold text-base text-black">{"ABCD"[i]}</span>
                  <button type="button" onClick={() => set({ answer: i })} className={`ml-auto min-h-9 rounded-lg px-3 text-xs font-bold ${ok ? "bg-ok text-black" : "bg-white/10 text-soft"}`}>{ok ? "✓ Doğru cevap" : "Doğru"}</button>
                </div>
                <div className="space-y-2">
                  <Input placeholder={`Seçenek ${i + 1} (Türkçe)`} value={v.opts_tr[i]} onChange={(e) => setOpt("opts_tr", i, e.target.value)} />
                  <Input placeholder={`Option ${i + 1} (English) · boşsa Türkçesi`} value={v.opts_en[i]} onChange={(e) => setOpt("opts_en", i, e.target.value)} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted">Seçenekler oyunda her seferinde karıştırılır.</p>
      </div>
      <SaveBar>
        <button type="button" className="btn btn-gold flex-1 sm:flex-none" onClick={save} disabled={busy}>{busy ? "…" : "Kaydet"}</button>
        <button type="button" className="min-h-11 rounded-lg px-4 text-sm font-semibold text-soft" onClick={done}>Kapat</button>
        {msg && <p className="w-full text-sm text-ember">{msg}</p>}
      </SaveBar>
    </section>
  );
}

/* ── Photo helpers ──────────────────────────────────────────────────────────────────────────────────────────── */
const publicUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/site/${path}`;

/** Shrinks a photo to at most 1600 px and re-encodes it as WebP in the browser, so pages stay fast. */

/* ── Nickname filter ─────────────────────────────────────────────────────────────────────────────────────────── */
export function Banned({ call }: { call: Call }) {
  const [data, setData] = useState<{ words: string[]; hits: string[] } | null>(null), [word, setWord] = useState(""), [msg, setMsg] = useState("");
  const load = useCallback(() => call<{ words: string[]; hits: string[] }>("admin_banned").then(setData).catch((e) => setMsg(e.message)), [call]);
  useEffect(() => { load(); }, [load]);
  const set = async (w: string, banned: boolean) => {
    try { await call("admin_banned_set", { w, banned }); setWord(""); setMsg(""); load(); }
    catch (e) { setMsg((e as Error).message === "word" ? "Yalnızca harf ve rakam; 2–30 karakter, boşluksuz." : (e as Error).message); }
  };
  return (
    <section className="plate mt-8 space-y-4 p-5">
      <h2 className="text-lg font-bold">Takma ad filtresi</h2>
      <p className="text-xs text-muted">Bu kelimeleri içeren yeni takma adlar alınamaz. 5 harf ve üzeri kelimeler adın içinde her yerde, daha kısa olanlar yalnızca ayrı bir kelime olarak yakalanır (ör. &quot;aq&quot;, &quot;Aquaman&quot;ı engellemez).</p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (word.trim()) set(word, true); }}>
        <input className="field !py-2.5" placeholder="Kelime ekle" value={word} onChange={(e) => setWord(e.target.value)} />
        <button className="btn btn-doom !px-4 !py-2.5">Ekle</button>
      </form>
      {msg && <p className="text-sm text-ember">{msg}</p>}
      <div className="flex flex-wrap gap-2">
        {data?.words.map((w) => <span key={w} className="inline-flex items-center gap-2 rounded-full border border-line-strong px-3 py-1 text-xs">{w}<button onClick={() => set(w, false)} className="text-ember" aria-label={`${w} kaldır`}>✕</button></span>)}
      </div>
      {data && data.hits.length > 0 && (
        <div className="border-t border-line pt-4">
          <p className="text-sm font-semibold text-gold">Listeye takılan mevcut takma adlar ({data.hits.length})</p>
          <p className="text-xs text-muted">Bunlar filtreden önce alınmış. Yukarıdaki oyuncu listesinden silebilirsin.</p>
          <p className="mt-2 text-sm">{data.hits.join(", ")}</p>
        </div>
      )}
    </section>
  );
}

/* ── A photo for a question: uploaded at once, kept in the form until the question is saved ─────────────────────── */
export function ImageField({ sb, prefix, value, onChange, hint, portrait }: { sb: SB; prefix: "trivia" | "questions" | "fighters"; value: string | null; onChange: (path: string | null) => void; hint?: string; portrait?: boolean }) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [note, setNote] = useState(""), [dims, setDims] = useState<[number, number] | null>(null);
  useEffect(() => { setDims(null); if (value) photoSize(publicUrl(value)).then(setDims).catch(() => {}); }, [value]);
  async function pick(file: File) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setMsg("Yalnızca JPG, PNG ya da WebP."); return; }
    if (file.size > 25 * 1024 * 1024) { setMsg("Dosya çok büyük (en fazla 25 MB)."); return; }
    setBusy(true); setMsg(""); setNote("");
    try {
      const p = await preparePhoto(file);
      const path = `${prefix}/${Date.now()}.${p.ext}`;
      const { error } = await sb.storage.from("site").upload(path, p.blob, { contentType: p.type, cacheControl: "31536000", upsert: false });
      if (error) throw new Error(error.message);
      setNote(p.upscaled
        ? `Kaynak küçüktü (${p.from.join("×")}); ${p.to.join("×")} piksele büyütülüp netleştirildi. Daha büyük bir fotoğraf (en az ${portrait ? "1200×1600" : "1600 piksel genişlik"}) her zaman daha net olur.`
        : p.from[0] === p.to[0] ? `${p.to.join("×")} piksel, olduğu gibi yüklendi.` : `${p.from.join("×")} → ${p.to.join("×")} piksel, yüksek kaliteyle küçültüldü.`);
      onChange(path);
    } catch (e) { setMsg("Yüklenemedi: " + (e as Error).message); } finally { setBusy(false); }
  }
  const low = dims && Math.max(...dims) < GOOD;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed border-white/20 p-3 sm:flex-row sm:items-center">
      <div className={`relative grid w-full shrink-0 place-items-center overflow-hidden rounded-lg bg-black/40 text-[0.65rem] text-muted ${portrait ? "aspect-[3/4] max-w-40 sm:w-32" : "aspect-video sm:w-40"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a preview of the stored file */}
        {value ? <img src={publicUrl(value)} alt="" className="size-full object-cover" style={portrait ? { objectPosition: "50% 20%" } : undefined} /> : "Fotoğraf yok"}
        {busy && <span className="absolute inset-0 grid place-items-center bg-black/70 text-xs text-fg">Hazırlanıyor…</span>}
      </div>
      <div className="space-y-2">
        <p className="text-xs text-muted">{hint ?? "İsteğe bağlı: soruda gösterilecek fotoğraf (yatay olması iyi olur). Telifsiz ya da sana ait olmalı."}</p>
        {dims && <p className={`text-xs ${low ? "text-ember" : "text-ok"}`}>{dims.join("×")} piksel{low ? " · düşük çözünürlük, tablet ve bilgisayarda bulanık görünebilir" : " · yeterli çözünürlük"}</p>}
        <div className="flex items-center gap-3">
          <label className="btn btn-comic !px-4 !py-2 cursor-pointer">
            {value ? "Değiştir" : "Fotoğraf ekle"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pick(f); }} />
          </label>
          {value && <button type="button" className="text-xs text-ember" onClick={() => onChange(null)}>Kaldır</button>}
        </div>
        {note && <p className="text-xs text-soft">{note}</p>}
        {msg && <p className="text-xs text-ember">{msg}</p>}
      </div>
    </div>
  );
}

/** After a question is saved with a different photo, the old file is removed from storage. */
export async function dropOld(sb: SB, before: string | null, after: string | null) {
  if (before && before !== after) await sb.storage.from("site").remove([before]);
}

/* ── Battle Quiz characters ─────────────────────────────────────────────────────────────────────────────────── */
type FStat = "power" | "speed" | "durability" | "intellect" | "combat" | "energy" | "tier";
const FSTATS: [FStat, string, string][] = [
  ["power", "Güç", "Fiziksel güç: kaldırma ve vurma"], ["speed", "Hız", "Koşma, uçma ve refleks; ışınlanma ve portal sayılmaz"],
  ["durability", "Dayanıklılık", "Darbeye dayanma ve iyileşme; kalkan ve zırh dahil"], ["intellect", "Zekâ", "Bilim, strateji ve bilgi"],
  ["combat", "Dövüş", "Dövüş becerisi ve tecrübe; güçten bağımsız"], ["energy", "Enerji", "Işın, büyü, ateş, psişik saldırı gibi enerji kullanımı"]];
const LEVELS = [10, 25, 40, 55, 70, 85, 100];
type Fighter = { id: number | null; name_tr: string; name_en: string; title_tr: string; title_en: string; image: string | null;
  stats: Record<FStat, number>; traits_tr: string[]; traits_en: string[]; active: boolean };
const ftotal = (f: Fighter) => f.stats.tier ?? 0;

/** Pixel sizes of stored photos, measured once each in the browser. */
function usePhotoDims(images: string[]) {
  const [dims, setDims] = useState<Record<string, [number, number]>>({});
  const key = images.join("|");
  useEffect(() => {
    for (const image of images) if (!dims[image]) photoSize(publicUrl(image)).then((d) => setDims((x) => ({ ...x, [image]: d }))).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps -- measure each new photo once
  }, [key]);
  return dims;
}

/**
 * Finds the low-resolution photos among `items` and, on request, scales each one up to MIN with sharpening,
 * uploads it as a new file and points its row at it. Old files are kept.
 */
export function SharpenBox({ sb, items, prefix, done }: { sb: SB; items: { image: string; save: (path: string) => Promise<unknown> }[]; prefix: "fighters" | "questions" | "trivia"; done: () => void }) {
  const dims = usePhotoDims(items.map((i) => i.image)), [fix, setFix] = useState<{ done: number; total: number; err: number } | null>(null);
  const lowRes = items.filter((i) => dims[i.image] && Math.max(...dims[i.image]) < GOOD);
  async function sharpenAll() {
    if (!confirm(`${lowRes.length} düşük çözünürlüklü fotoğraf büyütülüp netleştirilecek. Eski dosyalar silinmez. Devam edilsin mi?`)) return;
    setFix({ done: 0, total: lowRes.length, err: 0 });
    for (const it of lowRes) {
      try {
        const src = await (await fetch(publicUrl(it.image), { cache: "no-store" })).blob();
        const p = await preparePhoto(src);
        const path = `${prefix}/${Date.now()}.${p.ext}`;
        const { error } = await sb.storage.from("site").upload(path, p.blob, { contentType: p.type, cacheControl: "31536000", upsert: false });
        if (error) throw new Error(error.message);
        await it.save(path);
        setFix((x) => x && { ...x, done: x.done + 1 });
      } catch { setFix((x) => x && { ...x, done: x.done + 1, err: x.err + 1 }); }
    }
    done();
  }
  if (!lowRes.length && !fix) return null;
  return (
    <div className="rounded-xl border border-ember/40 bg-ember/10 p-3 text-sm">
      {fix ? (
        <p>{fix.done < fix.total ? `Netleştiriliyor… ${fix.done}/${fix.total}` : `Bitti: ${fix.total - fix.err} fotoğraf netleştirildi${fix.err ? `, ${fix.err} tanesinde hata oldu` : ""}.`}</p>
      ) : (
        <>
          <p><b>{lowRes.length}</b> fotoğraf düşük çözünürlüklü (uzun kenarı {GOOD} pikselden kısa); tablet ve bilgisayarda bulanık görünebilir.</p>
          <p className="mt-1 text-xs text-soft">En iyisi daha büyük bir fotoğraf yüklemek. Hemen bir iyileştirme için: fotoğraflar 1600 piksele kaliteli biçimde büyütülüp hafifçe netleştirilir. Eski dosyalar silinmez.</p>
          <button type="button" className="btn btn-comic mt-2 !px-4 !py-2" onClick={sharpenAll}>Hepsini netleştir</button>
        </>
      )}
    </div>
  );
}

export function FightersTab({ call, sb }: { call: Call; sb: SB }) {
  const [rows, setRows] = useState<Fighter[]>([]), [msg, setMsg] = useState(""), [search, setSearch] = useState(""),
    [only, setOnly] = useState<"all" | "nophoto" | "draft">("all"), [editing, setEditing] = useState<number | "new" | null>(null);
  const load = useCallback(() => call<Fighter[]>("admin_fighters").then(setRows).catch((e) => setMsg(e.message)), [call]);
  useEffect(() => { load(); }, [load]);
  const shown = rows.filter((r) => (!search || `${r.name_tr} ${r.name_en} ${r.title_tr}`.toLocaleLowerCase("tr").includes(search.toLocaleLowerCase("tr")))
    && (only === "all" || (only === "nophoto" ? !r.image : !r.active)));
  const blank: Fighter = { id: null, name_tr: "", name_en: "", title_tr: "", title_en: "", image: null, active: true, traits_tr: ["", "", ""], traits_en: ["", "", ""],
    stats: { power: 40, speed: 40, durability: 40, intellect: 40, combat: 40, energy: 10, tier: 40 } };
  const done = () => { setEditing(null); load(); };
  const noPhoto = rows.filter((r) => !r.image).length;
  const dims = usePhotoDims(rows.flatMap((r) => (r.image ? [r.image] : [])));
  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-xl bg-white/[0.04] p-3 text-sm text-soft">
        <p>Her düelloda iki karakter ve bir özellik ya da &quot;teke tek kim kazanır&quot; (Genel güç) sorulur; doğru cevap puanı yüksek olandır. Cevaptan sonra oyuncu iki kartın tüm puanlarını görür.</p>
        <p>Puanlar Marvel&apos;ın resmî güç tablosu ölçeğini izler: 1–7 basamak, burada <b>10 · 25 · 40 · 55 · 70 · 85 · 100</b>. Bir basamak 15 puandır. Özellik sorusu en az 12, Genel güç sorusu en az 30 puan (iki basamak) fark olunca sorulur; böylece yakın, tartışmalı eşleşmeler sorulmaz.</p>
        <p>Filmler esas alınır. Karakterin kendi gücü ve hep taşıdığı donanımı (kalkan, zırh, çekiç) sayılır; Sonsuzluk Taşları gibi sonradan alınanlar sayılmaz.</p>
      </div>
      <button type="button" className="btn btn-gold w-full sm:w-auto" onClick={() => setEditing("new")}>+ Yeni karakter</button>
      <Input type="search" placeholder="🔎 Ara" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Seg value={only} onChange={setOnly} options={[["all", "Hepsi"], ["nophoto", `Fotoğrafsız (${noPhoto})`], ["draft", "Taslak"]]} />
      <p className="text-xs text-muted">{rows.filter((r) => r.active).length} yayında / {rows.length} karakter. Fotoğrafı olmayan karakter oyunda baş harfleriyle görünür. En iyi sonuç için dikey, en az 1200×1600 piksel fotoğraf yükleyin.</p>
      <SharpenBox sb={sb} items={rows.filter((r) => r.image).map((r) => ({ image: r.image!, save: (image: string) => call("admin_fighter_save", { fid: r.id, d: { ...r, image }, is_active: r.active }) }))} prefix="fighters" done={load} />
      {msg && <p className="text-sm text-doom">{msg}</p>}
      {editing === "new" && <FighterEditor f={blank} call={call} sb={sb} done={done} />}
      <ul className="grid gap-2 sm:grid-cols-2">
        {shown.map((r) => editing === r.id ? <li key={r.id} className="sm:col-span-2"><FighterEditor f={r} call={call} sb={sb} done={done} /></li> : (
          <li key={r.id}>
            <button type="button" onClick={() => setEditing(r.id)} className={`g-panel flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-white/5 ${r.active ? "" : "opacity-50"}`}>
              <span className="grid aspect-[3/4] w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-black/40 text-sm font-black text-white/30">
                {/* eslint-disable-next-line @next/next/no-img-element -- a preview of the stored file */}
                {r.image ? <img src={publicUrl(r.image)} alt="" className="size-full object-cover" style={{ objectPosition: "50% 20%" }} /> : r.name_tr.split(/\s+/).map((w) => w[0]).join("").slice(0, 2)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{r.name_tr}</span>
                <span className="block truncate text-xs text-muted">{r.title_tr}</span>
                <span className="mt-1 flex flex-wrap gap-1.5">
                  {!r.image && <Chip tone="bg-ember/20 text-ember">Fotoğraf yok</Chip>}
                  {r.image && dims[r.image] && Math.max(...dims[r.image]) < GOOD && <Chip tone="bg-ember/20 text-ember">Düşük çözünürlük</Chip>}
                  {!r.active && <Chip>Taslak</Chip>}
                </span>
              </span>
              <span className="shrink-0 text-right text-xs text-muted">Genel<b className="block text-base text-fg tabular-nums">{ftotal(r)}</b></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FighterEditor({ f, call, sb, done }: { f: Fighter; call: Call; sb: SB; done: () => void }) {
  const [v, setV] = useState<Fighter>({ ...f, stats: Object.fromEntries(([...FSTATS.map((x) => x[0]), "tier"] as FStat[]).map((k) => [k, f.stats[k] ?? 40])) as Fighter["stats"], traits_tr: [0, 1, 2].map((i) => f.traits_tr[i] ?? ""), traits_en: [0, 1, 2].map((i) => f.traits_en[i] ?? "") });
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const set = (p: Partial<Fighter>) => setV((x) => ({ ...x, ...p }));
  const setTrait = (k: "traits_tr" | "traits_en", i: number, t: string) => setV((x) => ({ ...x, [k]: x[k].map((o, n) => (n === i ? t : o)) }));
  const setStat = (k: FStat, n: number) => setV((x) => ({ ...x, stats: { ...x.stats, [k]: Math.max(1, Math.min(100, Math.round(n) || 1)) } }));
  async function save() {
    setBusy(true); setMsg("");
    try {
      const r = await call<{ id: number; replaced: string | null }>("admin_fighter_save", { fid: v.id, d: v, is_active: v.active });
      if (r.replaced) await sb.storage.from("site").remove([r.replaced]);
      done();
    } catch (e) { setMsg((e as Error).message === "fighter" ? "Eksik ya da hatalı alan var: en az bir dilde isim gerekli, puanlar 1–100 arası olmalı." : (e as Error).message); }
    finally { setBusy(false); }
  }
  async function close() {
    // A photo uploaded here but never saved is removed again.
    if (v.image && v.image !== f.image) await sb.storage.from("site").remove([v.image]).catch(() => {});
    done();
  }
  return (
    <section className="g-panel space-y-5 px-4 pt-4 sm:px-5" style={{ boxShadow: "inset 0 0 0 1px #f0b429" }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold">{f.id ? f.name_tr : "Yeni karakter"}</p>
        <Toggle on={v.active} onChange={(active) => set({ active })} label="Yayında" />
      </div>
      <Field label="Fotoğraf">
        <ImageField sb={sb} prefix="fighters" value={v.image} onChange={(image) => set({ image })} portrait
          hint="Dikey (3:4) bir portre en iyi sonucu verir; yüz üst yarıda olsun. JPG, PNG ya da WebP. Kaydet'e basınca yayına girer." />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="İsim · Türkçe"><Input value={v.name_tr} maxLength={60} onChange={(e) => set({ name_tr: e.target.value })} /></Field>
        <Field label="Name · English (boşsa Türkçesi)"><Input value={v.name_en} maxLength={60} onChange={(e) => set({ name_en: e.target.value })} /></Field>
        <Field label="Unvan · Türkçe"><Input value={v.title_tr} maxLength={80} placeholder="ör. Gök gürültüsü tanrısı" onChange={(e) => set({ title_tr: e.target.value })} /></Field>
        <Field label="Title · English"><Input value={v.title_en} maxLength={80} placeholder="e.g. God of Thunder" onChange={(e) => set({ title_en: e.target.value })} /></Field>
      </div>
      <div>
        <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-soft">Özellik puanları · 1–100 · basamaklar 10 · 25 · 40 · 55 · 70 · 85 · 100</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {[...FSTATS, ["tier", "Genel güç", "Teke tek dövüşte ne kadar tehlikeli; toplam değil, ayrı bir değerlendirme"] as [FStat, string, string]].map(([k, label, hint]) => (
            <label key={k} className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2 ${k === "tier" ? "border-[#f0b429]/50 bg-[#f0b429]/10 sm:col-span-2" : "border-white/10 bg-black/25"}`}>
              <span className="w-24 shrink-0 text-sm font-semibold">{label}</span>
              <input type="range" min={1} max={100} value={v.stats[k] ?? 40} onChange={(e) => setStat(k, Number(e.target.value))} className="min-w-0 flex-1 accent-[#f0b429]" aria-label={label} />
              <input type="number" min={1} max={100} value={v.stats[k] ?? 40} onChange={(e) => setStat(k, Number(e.target.value))} className="w-14 rounded-md bg-black/40 px-2 py-1 text-right text-sm tabular-nums" aria-label={`${label} puanı`} />
              <span className="w-full text-[0.7rem] text-muted">{hint} · basamak {LEVELS.findIndex((x) => (v.stats[k] ?? 40) <= x) + 1 || 7}/7</span>
            </label>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-soft">Güçlü yönleri · kartta görünür (en fazla 3)</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="contents">
              <Input placeholder={`${i + 1}. özellik (Türkçe)`} maxLength={80} value={v.traits_tr[i]} onChange={(e) => setTrait("traits_tr", i, e.target.value)} />
              <Input placeholder={`Strength ${i + 1} (English)`} maxLength={80} value={v.traits_en[i]} onChange={(e) => setTrait("traits_en", i, e.target.value)} />
            </div>
          ))}
        </div>
      </div>
      <SaveBar>
        <button type="button" className="btn btn-gold flex-1 sm:flex-none" onClick={save} disabled={busy}>{busy ? "…" : "Kaydet"}</button>
        <button type="button" className="min-h-11 rounded-lg px-4 text-sm font-semibold text-soft" onClick={close}>Kapat</button>
        {msg && <p className="w-full text-sm text-ember">{msg}</p>}
      </SaveBar>
    </section>
  );
}
