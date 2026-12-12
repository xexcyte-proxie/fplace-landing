import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "fplaces",
    short_name: "fplaces",
    description: "Navigate, discover, and share your way through any venue.",
    start_url: "/",
    display: "browser",
    background_color: "#fbf9f7",
    theme_color: "#e07a33",
    icons: [
      { src: "/img/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/img/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
