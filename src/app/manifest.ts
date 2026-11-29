import type { MetadataRoute } from "next";

// Installable web app. On Android (Chrome), once installed, "Nagrik AI" appears in the gallery's
// Share menu: the photo is caught by public/sw.js and opened in the report chat (/try?shared=1).
// iPhone doesn't support share targets for web apps.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Nagrik AI: report civic problems",
    short_name: "Nagrik AI",
    description: "Report a civic problem anywhere in India: photo, voice note or text. Tracked until it's really fixed.",
    start_url: "/app", // phone: opens the chat; tablet/laptop: the same app in a phone-sized frame
    orientation: "portrait",
    scope: "/",
    display: "standalone",
    background_color: "#12372a",
    theme_color: "#12372a",
    lang: "en-IN",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    share_target: {
      action: "/share-target",
      method: "POST",
      enctype: "multipart/form-data",
      params: { title: "title", text: "text", url: "url", files: [{ name: "image", accept: ["image/*"] }] },
    },
  } as MetadataRoute.Manifest;
}
