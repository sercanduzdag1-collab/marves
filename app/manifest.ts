import type { MetadataRoute } from "next";

/** Lets phones install the site like an app: own icon, full screen, no browser bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KEHANET · Doomsday tahmin oyunu", short_name: "KEHANET", start_url: "/tr", scope: "/", display: "standalone",
    orientation: "portrait", background_color: "#09090a", theme_color: "#ec1d24", lang: "tr",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" }, { src: "/apple-icon", sizes: "180x180", type: "image/png" }],
  };
}
