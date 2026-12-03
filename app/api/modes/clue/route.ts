import { rpc } from "@/lib/db";
import { bad, body, fail, int, ok, UUID } from "@/lib/api";

export async function POST(req: Request) {
  const b = await body(req); if (!b) return bad("forbidden", 403);
  const n = int(b.n, 100);
  if (typeof b.run !== "string" || !UUID.test(b.run) || n === null) return bad();
  try { return ok(await rpc("mode_clue", { run: b.run, n })); } catch (e) { return fail(e); }
}
