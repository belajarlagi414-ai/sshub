/* SSHub — sw.js: membuat aplikasi terbuka cepat dan bisa dipasang di HP.
   Data toko dan Apps Script TIDAK pernah disimpan di sini. Naikkan VERSI setiap kali berkas tampilan berubah. */
const VERSI = '2.0.0', INTI = 'sshub-inti-' + VERSI, MEDIA = 'sshub-media-1', HURUF = 'sshub-huruf-1', q = '?v=' + VERSI;
const BERKAS = ['/', '/kelola', '/css/gaya.css' + q, ...['inti', 'blok', 'publik', 'toko', 'pwa', 'ekspor', 'kelola', 'hal-produk', 'hal-ai', 'hal-jual', 'hal-tagihan', 'hal-pelanggan', 'hal-promo', 'hal-uang', 'hal-tim', 'hal-atur'].map((n) => '/js/' + n + '.js' + q), '/js/config.js', '/js/qr.js', '/gambar/hero.jpg', '/gambar/ikon.svg', '/gambar/ikon-192.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(INTI).then((c) => Promise.all(BERKAS.map((b) => fetch(new Request(b, { cache: 'reload' })).then((r) => r.ok && !r.redirected && c.put(b, r)).catch(() => 0)))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('sshub-') && ![INTI, MEDIA, HURUF].includes(n)).map((n) => caches.delete(n)))).then(() => self.clients.claim())));

const simpan = async (nama, req, r, maks) => { if (r && (r.ok || r.type === 'opaque') && !r.redirected) { const c = await caches.open(nama); await c.put(req, r.clone()); if (maks) { const k = await c.keys(); if (k.length > maks) await Promise.all(k.slice(0, k.length - maks).map((x) => c.delete(x))); } } return r; };
const jaringanDulu = async (req, kunci, ms, catat) => {                 // jaringan, lalu salinan bila lambat atau putus
  const ada = await caches.match(kunci), jaring = fetch(req).then((r) => catat ? simpan(INTI, kunci, r) : r);
  if (!ada) return jaring;
  return Promise.race([jaring.catch(() => ada.clone()), new Promise((ok) => setTimeout(() => ok(ada.clone()), ms))]);
};
const simpananDulu = async (e, req, nama, maks, segarkan) => { const ada = await caches.match(req); const jaring = () => fetch(req).then((r) => simpan(nama, req, r, maks)); if (!ada) return jaring(); if (segarkan) e.waitUntil(jaring().catch(() => 0)); return ada; };

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || r.headers.has('range')) return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(simpananDulu(e, r, HURUF, 20));
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return;
  if (u.pathname.startsWith('/media/')) { if (!u.searchParams.has('v')) e.respondWith(simpananDulu(e, r, MEDIA, 220)); return; }
  if (r.mode === 'navigate') {
    if (u.pathname === '/kelola') return e.respondWith(simpananDulu(e, new Request('/kelola'), INTI, 0, true));
    return e.respondWith(jaringanDulu(r, '/', 2500, u.pathname === '/'));          // tanpa internet, katalog tetap terbuka dengan data terakhir di perangkat
  }
  if (u.pathname === '/js/config.js') return e.respondWith(jaringanDulu(r, '/js/config.js', 1500, true));
  e.respondWith(simpananDulu(e, r, INTI, 0, !u.searchParams.has('v')));
});
