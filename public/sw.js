// Nagrik AI service worker: only catches photos shared from the gallery (Android share sheet).
// The photo stays on the phone (in a local cache) until the person sends the complaint.
const SHARE_CACHE = "nagrik-share";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "POST" || url.pathname !== "/share-target") return;
  event.respondWith((async () => {
    try {
      const form = await event.request.formData();
      const file = form.get("image");
      const text = [form.get("title"), form.get("text"), form.get("url")].filter((v) => typeof v === "string" && v.trim()).join(" ");
      const cache = await caches.open(SHARE_CACHE);
      if (file && typeof file !== "string") {
        await cache.put("/shared/image", new Response(file, { headers: { "Content-Type": file.type || "image/jpeg" } }));
      }
      if (text) await cache.put("/shared/text", new Response(text));
      return Response.redirect("/try?shared=1", 303);
    } catch {
      return Response.redirect("/try?shared=0", 303);
    }
  })());
});
