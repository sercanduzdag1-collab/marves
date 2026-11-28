import "server-only";
import { existsSync } from "node:fs";
import { join } from "node:path";
/** An image slot: the file's address if it has been added to public/images, otherwise null. */
export const slot = (name: "hero" | "predict" | "play") => (existsSync(join(process.cwd(), "public/images", `${name}.jpg`)) ? `/images/${name}.jpg` : null);
