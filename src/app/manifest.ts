import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Luxebyicce — Elegance. Style. Quality.",
    short_name: "Luxebyicce",
    description:
      "Premium handbags, ladies' heels, slippers and fashion accessories. Order online with MoMo or card — delivered across Ghana.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7e8ec",
    theme_color: "#f7e8ec",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { src: "/logo.jpeg", sizes: "1280x853", type: "image/jpeg" },
    ],
  };
}
