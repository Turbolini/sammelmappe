/* Sammelmappe – Service Worker: Offline-Betrieb, Updates, „Teilen“-Ziel */
const VERSION = 'sm-2.5.0';
const CORE = ['./', 'index.html', 'rules.js', 'scan.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];
const VENDOR_CACHE = 'sm-vendor-1';
const VENDOR = ['tesseract.min.js', 'worker.min.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js', 'deu.traineddata.gz', 'pdf.min.mjs', 'pdf.worker.min.mjs'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION && k !== VENDOR_CACHE && k !== 'sm-share') await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Dateien, die aus anderen Apps über „Teilen“ kommen
  if (req.method === 'POST' && url.pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      try {
        const fd = await req.formData(); const files = fd.getAll('files').filter((f) => f && f.size);
        const c = await caches.open('sm-share'); let i = 0;
        for (const f of files) await c.put(new Request(`share/${Date.now()}-${i++}`), new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name || 'Dokument') } }));
      } catch (err) { /* ignorieren */ }
      return Response.redirect(new URL('./?share=1#/new', self.registration.scope).href, 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;

  const file = url.pathname.split('/').pop();
  if (VENDOR.includes(file)) { // große Bibliotheken: einmal laden, dann aus dem Speicher
    e.respondWith(caches.open(VENDOR_CACHE).then(async (c) => {
      const hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit;
      const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res;
    }));
    return;
  }
  if (req.mode === 'navigate') { // Seite: erst aus dem Speicher (schnell, offline), Update kommt über neue SW-Version
    e.respondWith(caches.match('index.html').then((hit) => hit || fetch(req)).catch(() => fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok && CORE.includes(file)) caches.open(VERSION).then((c) => c.put(req, res.clone()));
    return res;
  })));
});
