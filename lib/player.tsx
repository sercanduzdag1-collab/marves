"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * The player on this device: a nickname and the secret key that owns it, kept in this browser only.
 * The key never leaves except to prove the nickname is yours; the server stores only its hash.
 */
export type Player = { nick: string; key: string };
const STORE = "kehanet-player";
export const NICK = /^[\p{L}\p{N} ._-]{2,16}$/u;
export const KEY = /^[A-Za-z0-9_-]{32,64}$/;

export function makeKey() {
  const b = crypto.getRandomValues(new Uint8Array(30));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error ?? "error");
  return json as T;
}

type Ctx = { player: Player | null; ready: boolean; claim: (nick: string, key?: string) => Promise<Player>; signOut: () => void; asking: boolean; ask: (v: boolean) => void };
const PlayerCtx = createContext<Ctx | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [player, setPlayer] = useState<Player | null>(null);
  const [ready, setReady] = useState(false);
  const [asking, ask] = useState(false);
  useEffect(() => {
    try { const p = JSON.parse(localStorage.getItem(STORE) ?? "null"); if (p && NICK.test(p.nick) && KEY.test(p.key)) setPlayer(p); } catch {}
    setReady(true);
  }, []);
  const claim = useCallback(async (nick: string, key = makeKey()) => {
    const r = await post<{ nickname: string }>("/api/claim", { nick: nick.trim(), key });
    const p = { nick: r.nickname, key };
    setPlayer(p);
    try { localStorage.setItem(STORE, JSON.stringify(p)); } catch {}
    return p;
  }, []);
  const signOut = useCallback(() => { setPlayer(null); try { localStorage.removeItem(STORE); } catch {} }, []);
  return <PlayerCtx.Provider value={{ player, ready, claim, signOut, asking, ask }}>{children}</PlayerCtx.Provider>;
}

export function usePlayer() {
  const c = useContext(PlayerCtx);
  if (!c) throw new Error("usePlayer outside PlayerProvider");
  return c;
}
