import { rpc } from "@/lib/db";
import { fail, ok } from "@/lib/api";

export const dynamic = "force-dynamic";
export async function GET() {
  try { return ok(await rpc("trivia_top", { n: 50 }), { "Cache-Control": "public, max-age=0, s-maxage=10" }); } catch (e) { return fail(e); }
}
