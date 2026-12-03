import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Collectors",
    short_name: "Collectors",
    description: "We collect the stories that worked for brands. An archive of real campaigns, founder stories and product launches.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c0a08",
    theme_color: "#0c0a08",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
