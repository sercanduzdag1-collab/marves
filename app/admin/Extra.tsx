"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SUPABASE_URL } from "@/lib/env";
import type { Call, SB } from "./AdminApp";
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
      const { data: e, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `KEHANET panel ${Date.now()}` });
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
      ) : <p className="text-sm text-soft">Doğrulama uygulamandaki KEHANET panel kodunu gir.</p>}
      <input className="field text-center font-mono text-2xl tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoFocus />
      {error && <p className="text-sm text-ember">{error}</p>}
      <button className="btn btn-doom w-full" disabled={busy || code.length !== 6}>{busy ? "…" : "Doğrula"}</button>
      <button type="button" className="block w-full text-center text-xs text-muted hover:text-fg" onClick={() => sb.auth.signOut()}>Çıkış</button>
    </form>
  );
}

/* ── Statistics ──────────────────────────────────────────────────────────────────────────────────────────────── */
type Day = { day: string; players: number; trivia: number; daily: number; picks: number };
type Stats = { days: Day[]; players: number; predictors: number; picks: number; trivia_players: number; trivia_avg: number; trivia_top: number; daily_today: number; daily_avg_today: number; streak_top: number };
const SERIES = [["players", "Yeni oyuncu", "#ffd23f"], ["trivia", "Sonsuz mod oyunu", "#ec1d24"], ["daily", "Günlük oyun", "#2fe07c"], ["picks", "Tahmin işareti", "#1f6feb"]] as const;

export function StatsTab({ call }: { call: Call }) {
  const [s, setS] = useState<Stats | null>(null), [err, setErr] = useState(""), [series, setSeries] = useState<(typeof SERIES)[number][0]>("players");
  useEffect(() => { call<Stats>("admin_stats").then(setS).catch((e) => setErr(e.message)); }, [call]);
  if (err) return <p className="text-ember">{err}</p>;
  if (!s) return <p className="text-muted">…</p>;
  const tiles: [string, number | string][] = [
    ["Toplam oyuncu", s.players], ["Tahmin yapan", s.predictors], ["Tahmin işareti", s.picks], ["Sonsuz modda skoru olan", s.trivia_players],
    ["Sonsuz mod ortalama en iyi skor", s.trivia_avg], ["Sonsuz mod rekoru", s.trivia_top], ["Bugün günlük oynayan", s.daily_today],
    ["Bugünün ortalaması (5 üzerinden)", s.daily_avg_today], ["En uzun seri", s.streak_top],
  ];
  const [key, label, color] = SERIES.find((x) => x[0] === series)!;
  const max = Math.max(1, ...s.days.map((d) => d[key]));
  const total = s.days.reduce((a, d) => a + d[key], 0);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map(([l, v]) => <div key={l} className="plate p-4"><p className="display text-4xl">{v}</p><p className="mt-1 text-xs text-muted">{l}</p></div>)}
      </div>
      <section className="plate p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {SERIES.map(([k, l, c]) => (
            <button key={k} onClick={() => setSeries(k)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${series === k ? "text-black" : "border-line-strong text-soft"}`} style={series === k ? { background: c, borderColor: c } : undefined}>{l}</button>
          ))}
          <span className="ml-auto text-xs text-muted">Son 30 gün: <b className="text-fg">{total}</b></span>
        </div>
        <svg viewBox="0 0 300 120" className="h-48 w-full" role="img" aria-label={`${label}, son 30 gün`}>
          {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1="0" x2="300" y1={110 - f * 100} y2={110 - f * 100} stroke="rgb(255 255 255 / .07)" />)}
          {s.days.map((d, i) => {
            const h = (d[key] / max) * 100;
            return <rect key={d.day} x={i * 10 + 1.5} y={110 - h} width="7" height={Math.max(h, 0.5)} fill={color} rx="1"><title>{`${d.day}: ${d[key]}`}</title></rect>;
          })}
          <text x="0" y="119" fill="#77716b" fontSize="6">{s.days[0]?.day.slice(5)}</text>
          <text x="300" y="119" fill="#77716b" fontSize="6" textAnchor="end">bugün</text>
          <text x="300" y="8" fill="#77716b" fontSize="6" textAnchor="end">en çok {max}</text>
        </svg>
      </section>
      <p className="text-xs text-muted">Yalnızca toplam sayılar tutulur; kimin ne zaman oynadığı kaydedilmez. Sayımlar bu güncellemeyle başladı.</p>
    </div>
  );
}

/* ── Trivia questions ────────────────────────────────────────────────────────────────────────────────────────── */
type TQ = { id: number | null; diff: number; q_tr: string; q_en: string; opts_tr: string[]; opts_en: string[]; answer: number; active: boolean; asked: number; right: number; image: string | null; category?: string | null; fact_tr?: string | null; fact_en?: string | null };
const DIFF = ["", "Kolay", "Orta", "Zor"];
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
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input className="field !w-auto min-w-0 flex-1 !py-2.5" placeholder="Soru ara" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="field !w-auto !py-2.5 text-sm" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="id">Sıraya göre</option><option value="hard">En az bilinen önce</option><option value="easy">En çok bilinen önce</option>
        </select>
        <button className="btn btn-doom !px-4 !py-2.5" onClick={() => setEditing("new")}>+ Yeni soru</button>
      </div>
      <p className="text-xs text-muted">{rows.filter((r) => r.active).length} yayında / {rows.length} soru. Yüzde, sorunun kaç kez doğru bilindiğini gösterir (yalnızca toplamlar tutulur). Herkesin bildiği soruyu &quot;Kolay&quot;, kimsenin bilemediğini &quot;Zor&quot; yapabilir ya da yayından kaldırabilirsin.</p>
      {msg && <p className="text-sm text-doom">{msg}</p>}
      {editing === "new" && <TriviaEditor q={blank} call={call} sb={sb} done={() => { setEditing(null); load(); }} />}
      <ul className="space-y-2">
        {shown.map((r) => editing === r.id ? <li key={r.id}><TriviaEditor q={r} call={call} sb={sb} done={() => { setEditing(null); load(); }} /></li> : (
          <li key={r.id} className={`plate flex items-center gap-3 p-3 text-sm ${r.active ? "" : "opacity-50"}`}>
            <span className={`w-12 shrink-0 text-center text-[0.65rem] font-bold uppercase ${r.diff === 3 ? "text-ember" : r.diff === 2 ? "text-gold" : "text-ok"}`}>{DIFF[r.diff]}</span>
            <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.image && "🖼 "}{r.q_tr}</span><span className="block truncate text-xs text-muted">✓ {r.opts_tr[r.answer]}{r.category && CATS[r.category] ? ` · ${CATS[r.category][0]}` : ""}{r.fact_tr ? " · 💡" : ""}</span></span>
            <span className="w-24 shrink-0 text-right text-xs">
              {pct(r) === null ? <span className="text-muted">sorulmadı</span> : <><b>%{pct(r)}</b> <span className="text-muted">· {r.asked}</span>
                <span className="mt-1 block h-1 overflow-hidden rounded bg-white/10"><span className="block h-full bg-ok" style={{ width: `${pct(r)}%` }} /></span></>}
            </span>
            <button className="text-xs text-gold" onClick={() => setEditing(r.id)}>Düzenle</button>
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
    try { await call("admin_trivia_save", { qid: v.id, d: v.diff, tr: v.q_tr, en: v.q_en, otr: v.opts_tr, oen: v.opts_en, ans: v.answer, is_active: v.active, ...(v.image || q.image ? { img: v.image ?? null } : {}),
      ...(v.category || q.category || v.fact_tr || q.fact_tr || v.fact_en || q.fact_en ? { cat: v.category || null, ftr: v.fact_tr ?? null, fen: v.fact_en ?? null } : {}) }); await dropOld(sb, q.image, v.image); done(); }
    catch (e) { setMsg((e as Error).message === "trivia" ? "Eksik alan var: iki dilde soru ve dört seçenek gerekli." : (e as Error).message === "image" ? "Fotoğraf adresi geçersiz; yeniden yükleyin." : (e as Error).message === "category" ? "Geçersiz kategori." : (e as Error).message); }
    finally { setBusy(false); }
  }
  return (
    <section className="plate plate-glow space-y-3 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <select className="field !w-auto !py-2 text-sm" value={v.diff} onChange={(e) => set({ diff: Number(e.target.value) })}>{[1, 2, 3].map((d) => <option key={d} value={d}>{DIFF[d]}</option>)}</select>
        <label className="flex items-center gap-2 text-xs text-soft"><input type="checkbox" checked={v.active} onChange={(e) => set({ active: e.target.checked })} /> Yayında</label>
        {q.id && <span className="ml-auto text-xs text-muted">#{q.id}</span>}
      </div>
      <input className="field !py-2.5" placeholder="Soru (Türkçe)" value={v.q_tr} onChange={(e) => set({ q_tr: e.target.value })} />
      <input className="field !py-2.5" placeholder="Question (English)" value={v.q_en} onChange={(e) => set({ q_en: e.target.value })} />
      <ImageField sb={sb} prefix="trivia" value={v.image} onChange={(image) => set({ image })} />
      <select className="field !w-auto !py-2 text-sm" value={v.category ?? ""} onChange={(e) => set({ category: e.target.value || null })} aria-label="Kategori">
        <option value="">Kategori yok</option>
        {Object.entries(CATS).map(([k, [tr]]) => <option key={k} value={k}>{tr}</option>)}
      </select>
      <div className="grid gap-2 sm:grid-cols-2">
        <textarea className="field !py-2 text-sm" rows={2} placeholder="Biliyor muydun? (cevaptan sonra gösterilir)" value={v.fact_tr ?? ""} onChange={(e) => set({ fact_tr: e.target.value })} />
        <textarea className="field !py-2 text-sm" rows={2} placeholder="Did you know? (shown after the answer)" value={v.fact_en ?? ""} onChange={(e) => set({ fact_en: e.target.value })} />
      </div>
      <p className="text-xs text-muted">Doğru cevabın yanındaki daireyi işaretle. Seçenekler oyunda her seferinde karıştırılır.</p>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="grid grid-cols-[1.5rem_1fr_1fr] items-center gap-2">
          <input type="radio" name={`ans-${q.id ?? "new"}`} checked={v.answer === i} onChange={() => set({ answer: i })} aria-label={`${i + 1}. seçenek doğru`} />
          <input className={`field !py-2 text-sm ${v.answer === i ? "!border-ok" : ""}`} placeholder={`Seçenek ${i + 1}`} value={v.opts_tr[i]} onChange={(e) => setOpt("opts_tr", i, e.target.value)} />
          <input className={`field !py-2 text-sm ${v.answer === i ? "!border-ok" : ""}`} placeholder={`Option ${i + 1}`} value={v.opts_en[i]} onChange={(e) => setOpt("opts_en", i, e.target.value)} />
        </div>
      ))}
      <div className="flex items-center gap-3 border-t border-line pt-3">
        <button className="btn btn-doom !px-5 !py-2.5" onClick={save} disabled={busy}>Kaydet</button>
        <button className="text-xs text-muted" onClick={done}>Vazgeç</button>
        {msg && <span className="text-xs text-ember">{msg}</span>}
      </div>
    </section>
  );
}

/* ── Images ──────────────────────────────────────────────────────────────────────────────────────────────────── */
const SLOTS = [
  ["hero", "Ana sayfa · büyük kare", "Kırmızı bölümdeki eğik çerçeve. Kare görsel (en az 900×900)."],
  ["daily", "Günlük meydan okuma kartı", "Sarı kartın arka planı. Yatay görsel."],
  ["predict", "Tahmin modu kartı", "Kırmızı kartın arka planı. Yatay görsel."],
  ["play", "Sonsuz mod kartı", "Koyu kartın arka planı. Yatay görsel."],
] as const;
const publicUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/site/${path}`;

/** Shrinks a photo to at most 1600 px and re-encodes it as WebP in the browser, so pages stay fast. */
export async function prepare(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/webp", 0.84));
}

export function ImagesTab({ sb, call }: { sb: SB; call: Call }) {
  const [paths, setPaths] = useState<Record<string, string>>({}), [busy, setBusy] = useState<string | null>(null), [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const { data } = await sb.from("site_images").select("slot, path");
    setPaths(Object.fromEntries(((data ?? []) as { slot: string; path: string }[]).map((r) => [r.slot, r.path])));
  }, [sb]);
  useEffect(() => { load(); }, [load]);
  async function upload(slot: string, file: File) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setMsg("Yalnızca JPG, PNG ya da WebP."); return; }
    if (file.size > 20 * 1024 * 1024) { setMsg("Dosya çok büyük (en fazla 20 MB)."); return; }
    setBusy(slot); setMsg("");
    try {
      const blob = await prepare(file);
      const path = `${slot}/${Date.now()}.webp`;
      const { error } = await sb.storage.from("site").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
      if (error) throw new Error(error.message);
      await call("admin_set_image", { slot_name: slot, file_path: path });
      if (paths[slot]) await sb.storage.from("site").remove([paths[slot]]);
      setMsg("Yüklendi. Sitede en geç 30 saniye içinde görünür."); await load();
    } catch (e) { setMsg("Yüklenemedi: " + (e as Error).message); } finally { setBusy(null); }
  }
  async function remove(slot: string) {
    if (!confirm("Görsel kaldırılsın mı? Yerine tasarımın kendi çizimi görünür.")) return;
    setBusy(slot);
    try { await call("admin_set_image", { slot_name: slot, file_path: null }); if (paths[slot]) await sb.storage.from("site").remove([paths[slot]]); await load(); }
    catch (e) { setMsg((e as Error).message); } finally { setBusy(null); }
  }
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">Yalnızca kullanma hakkın olan (telifsiz ya da sana ait) görselleri yükle. Görseller yüklenmeden önce tarayıcında küçültülüp WebP&apos;ye çevrilir.</p>
      {msg && <p className="text-sm text-gold">{msg}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {SLOTS.map(([slot, title, hint]) => (
          <section key={slot} className="plate overflow-hidden">
            <div className="relative aspect-video bg-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element -- a preview of the stored file */}
              {paths[slot] ? <img src={publicUrl(paths[slot])} alt="" className="size-full object-cover" /> : <p className="grid size-full place-items-center text-xs text-muted">Görsel yok: tasarımın çizimi görünüyor</p>}
              {busy === slot && <div className="absolute inset-0 grid place-items-center bg-black/60 text-sm">Yükleniyor…</div>}
            </div>
            <div className="space-y-2 p-4">
              <p className="font-bold">{title}</p>
              <p className="text-xs text-muted">{hint}</p>
              <div className="flex items-center gap-3">
                <label className="btn btn-comic !px-4 !py-2 cursor-pointer">
                  {paths[slot] ? "Değiştir" : "Yükle"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={!!busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(slot, f); }} />
                </label>
                {paths[slot] && <button className="text-xs text-ember" onClick={() => remove(slot)} disabled={!!busy}>Kaldır</button>}
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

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
export function ImageField({ sb, prefix, value, onChange }: { sb: SB; prefix: "trivia" | "questions"; value: string | null; onChange: (path: string | null) => void }) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  async function pick(file: File) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setMsg("Yalnızca JPG, PNG ya da WebP."); return; }
    if (file.size > 20 * 1024 * 1024) { setMsg("Dosya çok büyük (en fazla 20 MB)."); return; }
    setBusy(true); setMsg("");
    try {
      const path = `${prefix}/${Date.now()}.webp`;
      const { error } = await sb.storage.from("site").upload(path, await prepare(file), { contentType: "image/webp", cacheControl: "31536000", upsert: false });
      if (error) throw new Error(error.message);
      onChange(path);
    } catch (e) { setMsg("Yüklenemedi: " + (e as Error).message); } finally { setBusy(false); }
  }
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line-strong p-3">
      <div className="relative grid aspect-video w-40 shrink-0 place-items-center overflow-hidden rounded-lg bg-black/40 text-[0.65rem] text-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- a preview of the stored file */}
        {value ? <img src={publicUrl(value)} alt="" className="size-full object-cover" /> : "Fotoğraf yok"}
        {busy && <span className="absolute inset-0 grid place-items-center bg-black/70 text-xs text-fg">Yükleniyor…</span>}
      </div>
      <div className="space-y-2">
        <p className="text-xs text-muted">İsteğe bağlı: soruda gösterilecek fotoğraf (yatay olması iyi olur). Telifsiz ya da sana ait olmalı.</p>
        <div className="flex items-center gap-3">
          <label className="btn btn-comic !px-4 !py-2 cursor-pointer">
            {value ? "Değiştir" : "Fotoğraf ekle"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pick(f); }} />
          </label>
          {value && <button type="button" className="text-xs text-ember" onClick={() => onChange(null)}>Kaldır</button>}
        </div>
        {msg && <p className="text-xs text-ember">{msg}</p>}
      </div>
    </div>
  );
}

/** After a question is saved with a different photo, the old file is removed from storage. */
export async function dropOld(sb: SB, before: string | null, after: string | null) {
  if (before && before !== after) await sb.storage.from("site").remove([before]);
}
