export default function manifest() {
  return {
    name: "DumpGrid — Photo Grid Maker",
    short_name: "DumpGrid",
    description:
      "Fast, client-side photo grid maker for 9:16 stories, IG posts, and monthly photo dumps.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c0c0e",
    theme_color: "#0c0c0e",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any maskable",
      },
    ],
  };
}
