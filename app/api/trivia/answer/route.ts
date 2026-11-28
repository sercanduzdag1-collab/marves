import { rpc } from "@/lib/db";
import { bad, body, fail, int, ok, UUID } from "@/lib/api";

export async function POST(req: Request) {
  const b = await body(req); if (!b) return bad("forbidden", 403);
  const n = int(b.n, 10000), choice = b.choice === null ? null : int(b.choice, 3);
  if (typeof b.run !== "string" || !UUID.test(b.run) || n === null || (b.choice !== null && choice === null)) return bad();
  try { return ok(await rpc("trivia_answer", { run: b.run, n, choice })); } catch (e) { return fail(e); }
}
