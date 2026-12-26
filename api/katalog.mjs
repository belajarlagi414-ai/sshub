/* SSHub — api/katalog.mjs (hanya dipakai bila situs dipasang di Vercel; di Cloudflare tugas ini dikerjakan _worker.js)
   1. /api/katalog : katalog dari Apps Script, disimpan 45 detik di Vercel.
   2. /media/ID    : foto dan video dari Google Drive.
   3. /produk/slug dan /promo/slug : menambah judul dan foto untuk pratinjau tautan di WhatsApp.
   4. /tagihan/KODE dan /kwitansi/KODE : halaman pembeli, tidak boleh masuk mesin pencari.
   Pengalihan alamat ada di vercel.json. Alamat server dibaca dari js/config.js, jadi cukup diisi di satu tempat. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const POLA = /https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/, ID = /^[\w-]{10,80}$/, POTONG = 4000000;
let GAS = '', HTML = '', salinan = null, paksaPada = 0;
const berkas = async (asal, nama, alamat, sah) => {                       // dari paket fungsi, atau dari situs sendiri
  try { const t = await readFile(join(process.cwd(), nama), 'utf8'); if (sah(t)) return t; } catch (e) { }
  const r = await fetch(asal + alamat, { redirect: 'follow' }), t = r.ok ? await r.text() : ''; return sah(t) ? t : '';
};
const alamat = async (asal) => GAS || (GAS = ((await berkas(asal, 'js/config.js', '/js/config.js', (t) => POLA.test(t))).match(POLA) || [''])[0]);
const beranda = async (asal) => HTML || (HTML = await berkas(asal, 'index.html', '/', (t) => t.includes('<!--OG-->')));

async function ambilKatalog(asal, paksa) {                                // { t: waktu, teks: JSON }
  if (salinan && !paksa && Date.now() - salinan.t < 45000) return salinan;
  try {
    const url = await alamat(asal); if (!url) throw 0;
    const teks = await (await fetch(url + '?katalog=1', { redirect: 'follow' })).text(); if (JSON.parse(teks).ok !== true) throw 0;
    return (salinan = { t: Date.now(), teks });
  } catch (e) { return salinan; }                                         // Apps Script sibuk: pakai salinan terakhir
}
async function katalog(asal) {
  const k = await ambilKatalog(asal), json = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (!k) return new Response('{"ok":false}', { status: 503, headers: json });
  return new Response(k.teks, { headers: { ...json, 'vercel-cdn-cache-control': 'max-age=45, stale-while-revalidate=300, stale-if-error=86400' } });
}
async function media(req, id, u) {
  const hilang = () => new Response('Tidak ditemukan', { status: 404, headers: { 'cache-control': 'public, max-age=60' } });
  if (!ID.test(id)) return hilang();
  const lama = 'public, max-age=31536000, immutable';
  if (u.searchParams.get('v') !== '1') {
    const w = Math.min(1600, Math.max(100, +u.searchParams.get('w') || 800));
    for (const s of ['https://lh3.googleusercontent.com/d/' + id + '=w' + w, 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + w]) {
      const r = await fetch(s, { redirect: 'follow' }), tipe = r.headers.get('content-type') || '';
      if (r.ok && /^image\//.test(tipe)) return new Response(await r.arrayBuffer(), { headers: { 'content-type': tipe, 'cache-control': lama, 'vercel-cdn-cache-control': 'max-age=31536000' } });
    }
    return hilang();
  }
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || ''), a = m ? +m[1] : 0, b = m ? Math.min(m[2] ? +m[2] : Infinity, a + POTONG - 1) : 0;   // video dikirim per potongan 4 MB
  for (const s of ['https://drive.usercontent.google.com/download?id=' + id + '&export=download', 'https://drive.google.com/uc?export=download&id=' + id]) {
    const r = await fetch(s, { redirect: 'follow', headers: m ? { range: 'bytes=' + a + '-' + b } : {} });
    if (!r.ok || /text\/html/.test(r.headers.get('content-type') || '')) continue;
    const h = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'cache-control': lama };
    if (!m) return new Response(r.body, { headers: h });
    if (r.status === 206 && r.headers.get('content-range')) return new Response(r.body, { status: 206, headers: { ...h, 'content-range': r.headers.get('content-range') } });
    const isi = await r.arrayBuffer(), n = isi.byteLength; if (a >= n) return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + n } });
    return new Response(isi.slice(a, Math.min(b, n - 1) + 1), { status: 206, headers: { ...h, 'content-range': 'bytes ' + a + '-' + Math.min(b, n - 1) + '/' + n } });
  }
  return hilang();
}
const aman = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pasang = (html, judul, toko, ket, url, asal, foto, jenis) => html.replace(/<title>.*?<\/title>/, () => '<title>' + aman(judul + ' | ' + toko) + '</title>').replace('<!--OG-->', () => '<meta property="og:type" content="' + jenis + '"><meta property="og:title" content="' + aman(judul) + '"><meta property="og:description" content="' + aman(ket) + '"><meta property="og:url" content="' + aman(url) + '">' + (foto && ID.test(foto) ? '<meta property="og:image" content="' + aman(asal + '/media/' + foto + '?w=800') + '">' : ''));
const halaman = (html, tambah) => new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...tambah } });
/* Produk atau promo yang baru diterbitkan belum ada di salinan: ambil ulang, paling sering sekali per 10 detik */
async function cari(asal, daftar, slug) {
  const buka = (k) => { const d = k && JSON.parse(k.teks).data; return d && { d, x: daftar(d).find((x) => x.slug === slug) }; };
  let h = buka(await ambilKatalog(asal)); if ((h && h.x) || Date.now() - paksaPada < 10000) return h;
  paksaPada = Date.now(); return buka(await ambilKatalog(asal, true));
}
async function pratinjau(asal, jenis, slug, u) {
  const html = await beranda(asal);
  try {
    const h = await cari(asal, jenis === 'produk' ? (d) => d.produk : (d) => (d.promo ? d.promo.halaman : []), slug);
    if (h && h.x) {
      const x = h.x, toko = h.d.toko, url = asal + '/' + jenis + '/' + slug; let hasil;
      if (jenis === 'produk') {
        const v = x.varian.find((y) => y.sku === u.searchParams.get('sku')) || x.varian[0], f = x.media.find((m) => m.jenis === 'foto' && (!m.warna || m.warna === v.warna)) || x.media.find((m) => m.jenis === 'foto');
        hasil = pasang(html, x.nama, toko.nama, (v.harga ? 'Rp' + String(v.harga).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' · ' : '') + v.warna + ' · ' + toko.nama, url, asal, f && f.f, 'product');
      } else {
        const a = x.blok.find((b) => b.t === 'hero') || x.blok[0], m = x.blok.find((b) => b.media);
        hasil = pasang(html, x.judul, toko.nama, a.teks || a.judul || toko.tagline, url, asal, m && (m.jenis === 'video' ? m.poster : m.media), 'website');
      }
      return halaman(hasil, { 'vercel-cdn-cache-control': 'max-age=60, stale-while-revalidate=300' });
    }
  } catch (e) { }
  return halaman(html);
}
export default {
  async fetch(req) {
    const u = new URL(req.url, 'https://' + (req.headers.get('host') || 'localhost')), asal = u.origin, jenis = u.searchParams.get('jenis') || '', kunci = u.searchParams.get('kunci') || '';
    if (jenis === 'media') return media(req, kunci, u);
    if (jenis === 'pembeli') return halaman(await beranda(asal), { 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' });
    if ((jenis === 'produk' || jenis === 'promo') && /^[a-z0-9-]+$/.test(kunci)) return pratinjau(asal, jenis, kunci, u);
    if (jenis) return halaman(await beranda(asal));
    return katalog(asal);
  }
};
