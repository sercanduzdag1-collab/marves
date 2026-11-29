import { rpc } from "@/lib/db";
import { bad, body, fail, ok, player } from "@/lib/api";

export async function POST(req: Request) {
  const b = await body(req); if (!b) return bad("forbidden", 403);
  const p = player(b); if (!p) return bad("nickname");
  try { return ok(await rpc("player_profile", { nick: p.nick, secret: p.secret })); } catch (e) { return fail(e); }
}
