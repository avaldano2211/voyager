// Lets the app open with no connection. Trips are not handled here: they are
// already in the browser's own storage.
const CACHE = "voyager-1";
const PAGES = ["/", "/viaje", "/compartir"];

/** Saves a page together with the scripts, styles and fonts it names. */
async function savePage(path, response) {
  const cache = await caches.open(CACHE);
  const html = await response.clone().text();
  const assets = new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g));
  await Promise.all(
    [...assets].map(async (asset) => {
      if (!(await cache.match(asset))) await cache.add(asset);
    }),
  );
  // Last, so that a saved page never lacks its files.
  await cache.put(path, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    Promise.all(
      PAGES.map(async (path) => {
        const response = await fetch(path, { cache: "reload" });
        if (!response.ok) throw new Error(`${path}: ${response.status}`);
        await savePage(path, response);
      }),
    ).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    // These files never change: their name does.
    event.respondWith(
      caches.match(request).then(async (saved) => {
        if (saved) return saved;
        const response = await fetch(request);
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
        }
        return response;
      }),
    );
  } else if (request.mode === "navigate" && PAGES.includes(url.pathname)) {
    event.respondWith(
      fetch(request).then(
        (response) => {
          if (response.ok) event.waitUntil(savePage(url.pathname, response.clone()).catch(() => {}));
          return response;
        },
        async () => (await caches.match(url.pathname)) ?? Response.error(),
      ),
    );
  }
});
