import { rpc } from "@/lib/db";
import { bad, fail, ok, UUID } from "@/lib/api";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const run = new URL(req.url).searchParams.get("run") ?? "";
  if (!UUID.test(run)) return bad();
  try { return ok(await rpc("mode_peek", { run }), { "Cache-Control": "public, max-age=0, s-maxage=60" }); } catch (e) { return fail(e); }
}
