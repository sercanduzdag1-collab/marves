import "server-only";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { db } from "./db";
import { SUPABASE_URL } from "./env";

/**
 * Image slots on the site. An image uploaded in the panel wins; otherwise a file of the same name in
 * public/images (hero.jpg …); otherwise none, and the design's own artwork shows.
 */
export const SLOTS = ["hero", "predict", "play", "daily"] as const;
export type Slot = (typeof SLOTS)[number];
const local = (s: Slot) => (existsSync(join(process.cwd(), "public/images", `${s}.jpg`)) ? `/images/${s}.jpg` : null);

export async function siteImages(): Promise<Record<Slot, string | null>> {
  const out = Object.fromEntries(SLOTS.map((s) => [s, local(s)])) as Record<Slot, string | null>;
  try {
    const { data } = await db().from("site_images").select("slot, path");
    for (const r of (data ?? []) as { slot: Slot; path: string }[]) {
      if (SLOTS.includes(r.slot)) out[r.slot] = `${SUPABASE_URL}/storage/v1/object/public/site/${r.path.split("/").map(encodeURIComponent).join("/")}`;
    }
  } catch { /* the table may not exist yet: fall back to local files */ }
  return out;
}
