import { SUPABASE_URL } from "./env";
/** Public address of a file in the site's storage bucket (images uploaded in the panel). */
export const mediaUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/site/${path.split("/").map(encodeURIComponent).join("/")}`;
