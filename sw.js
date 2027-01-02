/* Language Laboratory — service worker.
   Berkas aplikasi diambil dari jaringan lebih dulu (selalu versi terbaru), salinan tersimpan dipakai saat koneksi putus.
   Permintaan ke server lain (Supabase, Google Fonts, audio) tidak disentuh. */
const CACHE = 'lab-shell-v10';
const SHELL = ['./', 'index.html', 'config.js', 'i18n-dict.js', 'i18n.js', 'app.js', 'fitur.js', 'profil.js', 'pwa.js', 'admin.js','laporan.js','galeri.js','patokan.js','pustaka.js', 'present.js', 'tescert.js', 'kunci.js', 'latih.js', 'app.css',
  'manifest.webmanifest', 'icons/favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
