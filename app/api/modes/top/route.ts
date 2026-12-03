import { rpc } from "@/lib/db";
import { bad, fail, ok } from "@/lib/api";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const m = new URL(req.url).searchParams.get("m") ?? "";
  if (!["doomsday", "mystery", "battle"].includes(m)) return bad();
  try { return ok(await rpc("mode_top", { m, n: 50 }), { "Cache-Control": "public, max-age=0, s-maxage=10" }); } catch (e) { return fail(e); }
}
