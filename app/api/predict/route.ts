import { predictionData } from "@/lib/db";
import { fail, ok } from "@/lib/api";

export const dynamic = "force-dynamic";
export async function GET() {
  try { return ok(await predictionData(), { "Cache-Control": "public, max-age=0, s-maxage=15" }); } catch (e) { return fail(e); }
}
