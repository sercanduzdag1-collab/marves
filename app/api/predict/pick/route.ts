import { rpc } from "@/lib/db";
import { bad, body, fail, ok, player, UUID } from "@/lib/api";

export async function POST(req: Request) {
  const b = await body(req); if (!b) return bad("forbidden", 403);
  const p = player(b); if (!p) return bad("nickname");
  if (typeof b.question !== "string" || !UUID.test(b.question) || typeof b.option !== "string" || !/^[a-z0-9]{1,8}$/.test(b.option)) return bad();
  try { return ok(await rpc("pred_pick", { nick: p.nick, secret: p.secret, question: b.question, option: b.option })); } catch (e) { return fail(e); }
}
