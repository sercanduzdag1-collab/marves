import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

/** The database as an anonymous visitor: every game rule is enforced by its functions, not here. */
let client: ReturnType<typeof createClient> | null = null;
export const db = () => (client ??= createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }));

export class GameError extends Error {}
export async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await (db() as unknown as { rpc: (f: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }> }).rpc(fn, args);
  if (error) throw new GameError(error.message);
  return data as T;
}

export type PredQuestion = { id: string; position: number; q_tr: string; q_en: string; options: { id: string; tr: string; en: string }[]; image?: string | null };
export type PredState = { lock_at: string; locked: boolean; revealed: boolean; answers: Record<string, string> | null };
export type PredStats = { players: number; counts: Record<string, Record<string, number>> };
export type Board = { nickname: string; score: number; correct?: number; answered?: number }[];

export async function predictionData() {
  // Before database update 4 there is no image column: read the questions without it.
  const questions = async () => {
    const r = await db().from("pred_questions").select("id, position, q_tr, q_en, options, image").order("position");
    return r.error ? db().from("pred_questions").select("id, position, q_tr, q_en, options").order("position") : r;
  };
  const [q, state, stats] = await Promise.all([
    questions(),
    rpc<PredState>("pred_state"),
    rpc<PredStats>("pred_stats"),
  ]);
  if (q.error) throw new GameError(q.error.message);
  return { questions: (q.data ?? []) as unknown as PredQuestion[], state, stats };
}
