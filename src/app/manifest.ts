import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Voyager",
    short_name: "Voyager",
    description: "Organiza tus viajes: plan por días, reservas, gastos y maleta.",
    lang: "es",
    start_url: "/",
    display: "standalone",
    background_color: "#f1f4f3",
    theme_color: "#0b6477",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
