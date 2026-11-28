import { rpc } from "@/lib/db";
import { fail, ok } from "@/lib/api";

export const dynamic = "force-dynamic";
export async function GET() {
  try { return ok(await rpc("pred_board", { n: 100 }), { "Cache-Control": "public, max-age=0, s-maxage=15" }); } catch (e) { return fail(e); }
}
