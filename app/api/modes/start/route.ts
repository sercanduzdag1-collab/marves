import { rpc } from "@/lib/db";
import { bad, body, fail, ok, player, UUID } from "@/lib/api";

const MODES = ["doomsday", "mystery", "battle"];
export async function POST(req: Request) {
  const b = await body(req); if (!b) return bad("forbidden", 403);
  const p = player(b); if (!p) return bad("nickname");
  if (typeof b.mode !== "string" || !MODES.includes(b.mode)) return bad();
  const vs = b.vs == null ? null : typeof b.vs === "string" && UUID.test(b.vs) ? b.vs : undefined;
  if (vs === undefined) return bad();
  try { return ok(await rpc("mode_start", { nick: p.nick, secret: p.secret, m: b.mode, vs })); } catch (e) { return fail(e); }
}
