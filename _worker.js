/* SSHub — _worker.js (Cloudflare Pages)
   1. /api/katalog : katalog dari Apps Script, disimpan 45 detik agar tetap cepat saat ramai.
   2. /media/ID    : foto dan video dari Google Drive, disimpan di Cloudflare.
   3. /produk/slug dan /promo/slug : menambah judul dan foto untuk pratinjau tautan di WhatsApp.
   4. /tagihan/KODE dan /kwitansi/KODE : halaman pembeli, tidak boleh masuk mesin pencari.
   Alamat server dibaca dari js/config.js, jadi cukup diisi di satu tempat. */
let GAS = '';
async function alamat(req, env) {
  if (GAS) return GAS;
  const t = await (await env.ASSETS.fetch(new URL('/js/config.js', req.url))).text();
  const m = t.match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/);
  return (GAS = m ? m[0] : '');
}
async function katalog(req, env, ctx, paksa) {
  const c = caches.default, kunci = new Request(new URL('/api/katalog', req.url)), cadangan = new Request(new URL('/api/katalog-cadangan', req.url));
  const segar = (r) => new Response(r.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  const ada = await c.match(kunci); if (ada && !paksa) return segar(ada);
  try {
    const url = await alamat(req, env); if (!url) throw 0;
    const r = await fetch(url + '?katalog=1', { redirect: 'follow' }), teks = await r.text();
    if (JSON.parse(teks).ok !== true) throw 0;
    const buat = (s) => new Response(teks, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=' + s } });
    ctx.waitUntil(Promise.all([c.put(kunci, buat(45)), c.put(cadangan, buat(86400))]));
    return segar(buat(0));
  } catch (e) {                                              // Apps Script sibuk: pakai salinan terakhir
    const lama = await c.match(cadangan); return lama ? segar(lama) : new Response('{"ok":false}', { status: 503, headers: { 'content-type': 'application/json' } });
  }
}
async function media(req, id, u, ctx) {
  if (!/^[\w-]{10,80}$/.test(id)) return new Response('Tidak ditemukan', { status: 404 });
  const vid = u.searchParams.get('v') === '1', w = Math.min(1600, Math.max(100, +u.searchParams.get('w') || 800));
  const c = caches.default, dasar = new URL('/media/' + id + (vid ? '?v=1' : '?w=' + w), req.url).href;
  const minta = new Request(dasar, req.headers.has('range') ? { headers: { range: req.headers.get('range') } } : undefined);
  const ada = await c.match(minta); if (ada) return ada;
  const sumber = vid ? ['https://drive.usercontent.google.com/download?id=' + id + '&export=download', 'https://drive.google.com/uc?export=download&id=' + id]
    : ['https://lh3.googleusercontent.com/d/' + id + '=w' + w, 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + w];
  for (const s of sumber) {
    const r = await fetch(s, { redirect: 'follow' }), tipe = r.headers.get('content-type') || '';
    if (!r.ok || /text\/html/.test(tipe) || (!vid && !/^image\//.test(tipe))) continue;
    const isi = await r.arrayBuffer();
    const kepala = { 'content-type': vid ? 'video/mp4' : tipe, 'content-length': String(isi.byteLength), 'cache-control': 'public, max-age=31536000, immutable', 'accept-ranges': 'bytes' };
    ctx.waitUntil(c.put(new Request(dasar), new Response(isi.slice(0), { headers: kepala })));
    const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
    if (m && +m[1] < isi.byteLength) {
      const a = +m[1], b = m[2] ? Math.min(+m[2], isi.byteLength - 1) : isi.byteLength - 1;
      return new Response(isi.slice(a, b + 1), { status: 206, headers: { ...kepala, 'content-length': String(b - a + 1), 'content-range': 'bytes ' + a + '-' + b + '/' + isi.byteLength } });
    }
    return new Response(isi, { headers: kepala });
  }
  return new Response('Tidak ditemukan', { status: 404, headers: { 'cache-control': 'public, max-age=60' } });
}
const aman = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pasang = (html, judul, toko, ket, u, foto, jenis) => html.replace(/<title>.*?<\/title>/, () => '<title>' + aman(judul + ' | ' + toko) + '</title>').replace('<!--OG-->', () => '<meta property="og:type" content="' + jenis + '"><meta property="og:title" content="' + aman(judul) + '"><meta property="og:description" content="' + aman(ket) + '"><meta property="og:url" content="' + aman(u.origin + u.pathname) + '">' + (foto && /^[\w-]{10,80}$/.test(foto) ? '<meta property="og:image" content="' + aman(u.origin + '/media/' + foto + '?w=800') + '">' : ''));
const halaman = (html, tambah) => new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...tambah } });
const beranda = async (req, env) => (await env.ASSETS.fetch(new URL('/', req.url))).text();
/* Produk atau promo yang baru diterbitkan belum ada di salinan 45 detik: ambil ulang, paling sering sekali per 10 detik */
async function cari(req, env, ctx, uji) {
  const k = await (await katalog(req, env, ctx)).json(); if (k.ok && uji(k.data)) return k;
  const c = caches.default, tanda = new Request(new URL('/api/katalog-paksa', req.url)); if (await c.match(tanda)) return k;
  ctx.waitUntil(c.put(tanda, new Response('1', { headers: { 'cache-control': 'public, max-age=10' } })));
  return (await katalog(req, env, ctx, true)).json();
}
async function produk(req, env, ctx, slug, u) {
  let html = await beranda(req, env);
  try {
    const k = await cari(req, env, ctx, (d) => d.produk.some((x) => x.slug === slug)), p = k.ok && k.data.produk.find((x) => x.slug === slug);
    if (p) {
      const v = p.varian.find((x) => x.sku === u.searchParams.get('sku')) || p.varian[0], f = p.media.find((m) => m.jenis === 'foto' && (!m.warna || m.warna === v.warna)) || p.media.find((m) => m.jenis === 'foto');
      html = pasang(html, p.nama, k.data.toko.nama, (v.harga ? 'Rp' + String(v.harga).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' · ' : '') + v.warna + ' · ' + k.data.toko.nama, u, f && f.f, 'product');
    }
  } catch (e) { }
  return halaman(html);
}
async function promo(req, env, ctx, slug, u) {
  let html = await beranda(req, env);
  try {
    const k = await cari(req, env, ctx, (d) => d.promo && d.promo.halaman.some((x) => x.slug === slug)), l = k.ok && k.data.promo && k.data.promo.halaman.find((x) => x.slug === slug);
    if (l) { const a = l.blok.find((b) => b.t === 'hero') || l.blok[0], m = l.blok.find((b) => b.media); html = pasang(html, l.judul, k.data.toko.nama, a.teks || a.judul || k.data.toko.tagline, u, m && (m.jenis === 'video' ? m.poster : m.media), 'website'); }
  } catch (e) { }
  return halaman(html);
}
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname; let m;
    if (p === '/api/katalog') return katalog(req, env, ctx);
    if ((m = /^\/media\/([^/]+)$/.exec(p))) return media(req, m[1], u, ctx);
    if ((m = /^\/produk\/([a-z0-9-]+)\/?$/.exec(p))) return produk(req, env, ctx, m[1], u);
    if ((m = /^\/promo\/([a-z0-9-]+)\/?$/.exec(p))) return promo(req, env, ctx, m[1], u);
    if (/^\/(tagihan|kwitansi)\/[^/]+\/?$/.test(p)) return halaman(await beranda(req, env), { 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' });
    return env.ASSETS.fetch(req);
  }
};
