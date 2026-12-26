/* SSHub — toko.js: katalog untuk pengunjung, detail varian, keranjang, dan pesan WhatsApp. */
(function () {
  'use strict';
  var $ = U.$, $$ = U.$$, esc = U.esc, rp = U.rp, ikon = U.ikon, CFG = window.SSHUB;
  var el, D = null, S = { kat: 'Semua', q: '', urut: 'baru', ukuran: '', warna: '', min: 0, maks: 0, ada: false }, buka = null, pantau = null, jam = null;
  var tenang = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, hemat = navigator.connection && navigator.connection.saveData;
  var kini = CFG.kirim ? '/' : location.pathname, promo = null, publik = null, asal = null;
  var adaHarga = function () { return !D || D.toko.harga !== false; }, bisaPesan = function () { return !D || D.toko.wa !== false; };
  var ST = { ada: ['Tersedia', 's-hijau'], sisa: ['Sisa sedikit', 's-kuning'], habis: ['Habis', 's-merah'] };

  /* Keranjang disimpan di perangkat pengunjung */
  var K = {
    isi: {}, muat: function () { this.isi = U.simpan.baca('sshub_keranjang', {}) || {}; }, simpan: function () { U.simpan.tulis('sshub_keranjang', this.isi); gambarBawah(); },
    ubah: function (sku, n) { if (n <= 0) delete this.isi[sku]; else { if (!this.isi[sku]) lacak('keranjang', sku); this.isi[sku] = Math.min(50, n); } this.simpan(); },
    baris: function () { var s = this; return Object.keys(this.isi).map(function (k) { var x = cari(k); return x && { p: x.p, v: x.v, qty: s.isi[k] }; }).filter(Boolean); },
    jumlah: function () { return this.baris().reduce(function (a, b) { return a + b.qty; }, 0); }, total: function () { return this.baris().reduce(function (a, b) { return a + (b.v.st === 'habis' ? 0 : b.qty * b.v.harga); }, 0); }
  };
  function cari(sku) { for (var i = 0; D && i < D.produk.length; i++) for (var j = 0; j < D.produk[i].varian.length; j++) if (D.produk[i].varian[j].sku === sku) return { p: D.produk[i], v: D.produk[i].varian[j] }; return null; }
  function unik(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
  function stokProduk(p) { return p.varian.some(function (v) { return v.st === 'ada'; }) ? 'ada' : p.varian.some(function (v) { return v.st === 'sisa'; }) ? 'sisa' : 'habis'; }
  function hargaMin(p) { return Math.min.apply(null, p.varian.map(function (v) { return v.harga; })); }
  function hargaTeks(p) { if (!adaHarga()) return 'Tanya harga'; var h = p.varian.map(function (v) { return v.harga; }), a = Math.min.apply(null, h), b = Math.max.apply(null, h); return a === b ? rp(a) : 'Mulai ' + rp(a); }
  function warnaKode(p) { var o = {}; p.varian.forEach(function (v) { o[v.warna] = o[v.warna] || v.kode; }); return Object.keys(o).map(function (w) { return [w, o[w]]; }); }

  /* ---------- Data: salinan di Cloudflare atau Vercel dulu, lalu langsung ke Apps Script ---------- */
  function muat(diam) {
    var tepi = CFG.kirim ? Promise.reject() : fetch('/api/katalog', { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) throw 0; return r.json(); }).then(function (r) { if (!r.ok) throw 0; return r.data; });
    return tepi.catch(function () { return API.panggil('toko.katalog', {}, { diam: diam }); }).then(function (d) { if (!CFG.kirim) U.simpan.tulis('sshub_katalog', { t: Date.now(), d: d }); return d; });
  }
  function segarkan() { if (document.hidden) return; muat(true).then(function (d) { if (JSON.stringify(d) === JSON.stringify(D)) return; D = d; if (!$('dialog[open]')) gambar(true); else gambarBawah(); }).catch(function () { }); }

  /* ---------- Tampilan ---------- */
  function kepala() {
    var t = D ? D.toko : { nama: 'SSHub', tagline: '' };
    return '<header class="t-kepala"><a class="t-merek" href="/" data-a="beranda">' + U.logo(46, t.logo) + '<h1 class="nama">' + esc(t.nama) + '<small>' + esc(t.tagline) + '</small></h1></a>' + (pesananku().length ? '<button type="button" class="bulat" data-a="pesananku" aria-label="Pesanan saya" style="width:48px;height:48px;border-radius:24px">' + ikon('tagihan', 24) + '</button>' : '') + '<button type="button" class="bulat" data-a="keranjang"' + (bisaPesan() ? '' : ' hidden') + ' aria-label="Buka keranjang" style="width:48px;height:48px;border-radius:24px;background:var(--aktif)">' + ikon('jual', 25) + '<span class="hitung" id="hitung" hidden></span></button></header>';
  }
  function saring() {
    var q = S.q.toLowerCase().trim();
    var h = D.produk.filter(function (p) {
      if (S.kat !== 'Semua' && p.kategori !== S.kat) return false;
      if (q && (p.nama + ' ' + p.kategori + ' ' + p.bahan + ' ' + p.varian.map(function (v) { return v.warna; }).join(' ')).toLowerCase().indexOf(q) < 0) return false;
      return p.varian.some(function (v) { return (!S.ukuran || v.ukuran === S.ukuran) && (!S.warna || v.warna === S.warna) && (!S.min || v.harga >= S.min) && (!S.maks || v.harga <= S.maks) && (!S.ada || v.st !== 'habis'); });
    });
    return h.sort(function (a, b) { return S.urut === 'murah' ? hargaMin(a) - hargaMin(b) : S.urut === 'laris' ? a.laris - b.laris : a.baru < b.baru ? 1 : -1; });
  }
  function nSaring() { return (S.ukuran ? 1 : 0) + (S.warna ? 1 : 0) + (S.min || S.maks ? 1 : 0) + (S.ada ? 1 : 0); }
  function kartu(p) {
    var f = p.media.filter(function (m) { return m.jenis === 'foto'; })[0], vid = p.media.filter(function (m) { return m.jenis === 'video'; })[0], st = stokProduk(p), w = warnaKode(p);
    var poster = vid && (vid.poster || (f && f.f));
    var m = vid ? '<video muted loop playsinline preload="none" data-f="' + esc(vid.f) + '" data-src="' + esc(U.video(vid.f)) + '" ' + (poster ? 'poster="' + esc(U.foto(poster, 600)) + '"' : '') + ' aria-label="Video ' + esc(p.nama) + '"></video><span class="p-putar">' + U.putar(18) + '</span>' : U.img(f && f.f, 600, p.nama);
    var satu = p.varian.length === 1;
    return '<article class="p-kartu"><button type="button" class="p-media" data-a="detail" data-id="' + p.slug + '" aria-label="Lihat ' + esc(p.nama) + '">' + m + '<span class="label ' + ST[st][1] + '">' + ST[st][0] + '</span>' + (p.label ? '<span class="label s-biru kn">' + (p.label === 'promo' ? 'Promo' : 'Baru') + '</span>' : '') + '</button>' +
      '<div class="p-isi"><div class="nm">' + esc(p.nama) + '</div><div class="baris rata"><span class="hg angka">' + hargaTeks(p) + '</span><span class="warna" aria-label="' + w.length + ' warna">' + w.slice(0, 4).map(function (x) { return '<i style="background:' + esc(x[1]) + '"></i>'; }).join('') + '</span></div>' +
      (!bisaPesan() ? '<button type="button" class="tombol sage kecil" data-a="detail" data-id="' + p.slug + '">Lihat detail</button>' : st === 'habis' ? '<button type="button" class="tombol lembut kecil" disabled>Stok habis</button>' : '<button type="button" class="tombol kecil" data-a="' + (satu ? 'tambah' : 'detail') + '" data-id="' + (satu ? esc(p.varian[0].sku) : p.slug) + '">' + (satu ? 'Tambah' : 'Pilih ukuran') + '</button>') + '</div></article>';
  }
  function gambar(diam) {
    var fokus = diam && document.activeElement && document.activeElement.id === 'cari';
    if (publik) return; if (promo) return gambarPromo();
    var pr = promoAktif()[0], h = kepala(), kat = ['Semua'].concat(D.kategori.filter(function (k) { return D.produk.some(function (p) { return p.kategori === k; }); }));
    if (!S.q && S.kat === 'Semua') h += '<section class="spanduk"><img src="gambar/hero.jpg" alt=""><div class="atas">' + (pr ? 'SEDANG BERLANGSUNG' : 'BARU DATANG') + '</div><div><h2>' + esc(pr ? pr.judul : D.toko.banner) + '</h2></div>' + (pr ? '<div><button type="button" class="tombol kecil" data-a="promo" data-id="' + esc(pr.slug) + '">Lihat promo</button></div>' : '') + '</section>';
    h += '<div class="t-alat"><label class="cari"><input type="search" id="cari" placeholder="Cari baju…" aria-label="Cari baju" value="' + esc(S.q) + '">' + ikon('cari') + '</label><button type="button" class="bulat" style="width:48px;height:48px;border-radius:24px" data-a="saring" aria-label="Filter dan urutan">' + ikon('saring') + (nSaring() ? '<span class="hitung">' + nSaring() + '</span>' : '') + '</button></div>';
    if (kat.length > 2) h += '<div class="chips kat" role="group" aria-label="Kategori">' + kat.map(function (k) { return '<button type="button" class="chip" data-a="kat" data-id="' + esc(k) + '" aria-pressed="' + (k === S.kat) + '">' + esc(k) + '</button>'; }).join('') + '</div>';
    h += '<div id="daftar"></div>' + (D.produk.some(function (p) { return p.media.some(function (m) { return m.ai; }); }) ? '<p class="redup kecil-t" style="text-align:center">Sebagian foto dan video adalah ilustrasi yang dibuat dengan AI.</p>' : '') + kaki() + (CFG.kirim ? '' : '<p class="t-tim"><a href="/kelola">Masuk sebagai tim toko</a></p>');
    el.innerHTML = h; gambarDaftar(); gambarBawah();
    if (fokus) { var c = $('#cari'); c.focus(); c.setSelectionRange(c.value.length, c.value.length); }
  }
  function kaki() {
    var t = D.toko, b = []; if (t.alamat) b.push([ 'toko', esc(t.alamat) ]); if (t.jam || t.minggu) b.push(['jam', 'Senin sampai Sabtu ' + (esc(t.jam) || 'tutup') + '<br>Minggu ' + (esc(t.minggu) || 'tutup')]); if (t.kemas) b.push(['kotak', 'Dikemas dalam ' + esc(t.kemas) + (t.gratis ? '<br>Gratis ongkir mulai ' + rp(t.gratis) : '')]); if (t.no_wa) b.push(['wa', '<a href="https://wa.me/' + esc(t.no_wa) + '" target="_blank" rel="noopener">Tanya lewat WhatsApp</a>']);
    return b.length ? '<footer class="t-kaki">' + b.map(function (x) { return '<div>' + ikon(x[0]) + '<span>' + x[1] + '</span></div>'; }).join('') + '</footer>' : '';
  }

  /* ---------- Halaman promo, pelacakan tanpa data pribadi, dan rute ---------- */
  function promoAktif() { var h = U.hari(); return ((D.promo || {}).halaman || []).filter(function (l) { return (!l.mulai || l.mulai <= h) && (!l.selesai || l.selesai >= h); }); }
  function sesi(k, v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k)); sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function sumber() { var u = CFG.kirim ? '' : new URLSearchParams(location.search).get('utm_source') || '', r = CFG.kirim ? '' : document.referrer; return u || (/instagram/.test(r) ? 'instagram' : /tiktok/.test(r) ? 'tiktok' : /facebook|fb\.com/.test(r) ? 'facebook' : /google\./.test(r) ? 'google' : 'langsung'); }
  var ev = [], evT; function lacak(j, sku) { if (!asal) return; ev.push({ j: j, sku: sku || '' }); clearTimeout(evT); evT = setTimeout(kirimEv, 2500); }
  function kirimEv(akhir) { if (!ev.length || !asal) return; var p = { sesi: asal.sesi, landing: asal.landing, sumber: asal.sumber, ev: ev.splice(0, 20) }; if (akhir && !CFG.kirim && navigator.sendBeacon) navigator.sendBeacon(CFG.GAS_URL, new Blob([JSON.stringify({ action: 'toko.event', payload: p })], { type: 'text/plain;charset=utf-8' })); else API.panggil('toko.event', p, { diam: true }).catch(function () { }); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) kirimEv(true); });
  var segarkanP = {};
  function gambarPromo() {
    var h = U.hari(), l = ((D.promo || {}).halaman || []).filter(function (x) { return x.slug === promo; })[0]; if (!l && !segarkanP[promo]) { segarkanP[promo] = 1; el.innerHTML = '<div class="lp-atas">' + kepala() + '</div><div class="kerangka" style="height:460px;margin:0 20px"></div>'; API.panggil('toko.katalog', {}).then(function (d) { D = d; if (promo) gambarPromo(); }, function () { if (promo) gambarPromo(); }); return; }      // baru diterbitkan: salinan di Cloudflare belum memuatnya
    if (!CFG.kirim && l) document.title = l.judul + ' | ' + D.toko.nama; el.className = 'toko lp-toko';
    if (!l || (l.selesai && l.selesai < h) || (l.mulai && l.mulai > h)) { el.innerHTML = '<div class="lp-atas">' + kepala() + '</div><div class="kartu kosong" style="margin:0 20px">' + ikon('promo', 34) + (l && l.mulai > h ? 'Promo ini mulai ' + U.tgl(l.mulai) + '.' : 'Promo ini sudah berakhir.') + '<br><button type="button" class="tombol" data-a="beranda">Lihat katalog</button></div>'; gambarBawah(); return; }
    if (!asal || asal.landing !== l.id) { asal = { landing: l.id, sumber: sumber(), sesi: (asal && asal.sesi) || U.rid() }; sesi('sshub_asal', asal); lacak('kunjungan'); }
    el.innerHTML = '<div class="lp-atas">' + kepala() + '</div>' + Blok.gambar(l.blok, { produk: D.produk, testimoni: D.promo.testimoni, kartu: kartu }) + '<div class="lp-atas">' + kaki() + '</div>'; gambarBawah();
  }
  function tujuan(t) { if (t === 'wa') { if (D.toko.no_wa) window.open('https://wa.me/' + D.toko.no_wa + '?text=' + encodeURIComponent('Halo ' + D.toko.nama + ', saya mau tanya tentang promonya.'), '_blank', 'noopener'); else U.toast('Nomor WhatsApp toko belum dipasang.', 'salah'); } else if (t.indexOf('produk:') === 0) detail(t.slice(7)); else ke('/'); }
  function ke(p) { if (CFG.kirim) kini = p; else { if (location.pathname !== p) history.pushState(null, '', p); kini = p; } rute(); window.scrollTo(0, 0); }
  function rute() {
    var m = /^\/(promo|tagihan|kwitansi)\/([^\/?#]+)/.exec(kini); promo = m && m[1] === 'promo' ? decodeURIComponent(m[2]) : null; publik = null; el.className = 'toko'; if (window.Publik) Publik.berhenti();
    if (m && m[1] !== 'promo') { publik = m[1]; var bw = $('#bawah'); if (bw) bw.remove(); Publik.buka(el, m[1], decodeURIComponent(m[2]), function () { ke('/'); }); return; }
    if (D) { if (!CFG.kirim) document.title = D.toko.nama; gambar(); } else mulaiMuat();
  }

  /* Kode pesanan yang pernah dibuat di perangkat ini */
  function pesananku() { return U.simpan.baca('sshub_pesanan', []) || []; }
  function lembarPesanan() { U.Lembar.buka({ judul: 'Pesanan saya', kelas: 'kecil', isi: '<p class="redup kecil-t">Pesanan yang dibuat dari perangkat ini. Buka untuk melihat tagihan, mengirim bukti bayar, atau mengecek pengiriman.</p><div>' + pesananku().map(function (p) { return '<button type="button" class="atur-b" style="width:100%;border-width:0 0 1px;background:none;text-align:left;cursor:pointer" data-p="' + esc(p.kode) + '" data-tutup><span>' + esc(p.no) + '<small>' + U.tgl(p.tgl) + '</small></span>' + ikon('panah', 20) + '</button>'; }).join('') + '</div>', siap: function (d) { d.addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (b) ke('/tagihan/' + b.getAttribute('data-p')); }); } }); }
  function gambarDaftar() {
    var l = saring();
    $('#daftar').innerHTML = l.length ? '<div class="produk">' + l.map(kartu).join('') + '</div>' : '<div class="kosong">' + ikon('cari', 34) + (D.produk.length ? 'Baju tidak ditemukan. Coba kata atau filter lain.<br><button type="button" class="tombol lembut" data-a="reset">Hapus filter</button>' : 'Belum ada produk yang tayang. Silakan kembali lagi nanti.') + '</div>';
    if (pantau) pantau.disconnect();
    if (!tenang && !hemat && window.IntersectionObserver) {        // video hanya berputar saat terlihat
      pantau = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { if (!v.src) v.src = v.getAttribute('data-src'); var p = v.play(); if (p) p.then(function () { v.classList.add('main'); }, function () { }); } else { v.pause(); v.classList.remove('main'); } }); }, { threshold: .6 });
      $$('#daftar video').forEach(function (v) { pantau.observe(v); });
    }
  }
  function gambarBawah() {
    var n = K.jumlah(), h = $('#hitung'), b = $('#bawah'); if (h) { h.hidden = !n; h.textContent = n; }
    if (!n || publik || !bisaPesan()) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'bawah'; b.className = 'bawah'; b.setAttribute('data-a', 'keranjang'); el.appendChild(b); }
    b.innerHTML = '<b class="angka">' + n + ' barang' + (adaHarga() ? ' · ' + rp(K.total()) : '') + '</b><span class="tm">Lihat keranjang</span>';
  }

  /* ---------- Detail produk ---------- */
  function jalur(p, sku) { return '/produk/' + p.slug + (sku ? '?sku=' + encodeURIComponent(sku) : ''); }
  var dasar = function () { return promo ? '/promo/' + promo : '/'; };
  function setJalur(u) { if (CFG.kirim) return; try { history.replaceState(null, '', u); } catch (e) { } }
  function detail(slug, sku) {
    var p = D.produk.filter(function (x) { return x.slug === slug; })[0]; if (!p) { U.toast('Produk ini sudah tidak tersedia.', 'salah'); setJalur(dasar()); return; } lacak('klik', p.varian[0].sku);
    var v = p.varian.filter(function (x) { return x.sku === sku; })[0] || p.varian.filter(function (x) { return x.st !== 'habis'; })[0] || p.varian[0], warna = v.warna, ukuran = v.ukuran, qty = 1, idx = 0;
    var uk = D.ukuran.concat(p.varian.map(function (x) { return x.ukuran; }));
    var semuaUkuran = unik(p.varian.map(function (x) { return x.ukuran; })).sort(function (a, b) { return uk.indexOf(a) - uk.indexOf(b); });
    var d = U.Lembar.buka({ judul: p.nama, kelas: 'lebar', isi: '<div class="detail"></div>', tutup: function () { buka = null; setJalur(dasar()); } }), kotak = $('.detail', d); buka = p.slug;
    function media() { var m = p.media.filter(function (x) { return !x.warna || x.warna === warna; }); return m.length ? m : p.media; }
    function pilihan() { return p.varian.filter(function (x) { return x.warna === warna && x.ukuran === ukuran; })[0]; }
    function lukis() {
      var m = media(), a = m[idx] || m[0], x = pilihan(); if (x) setJalur(jalur(p, x.sku));
      kotak.innerHTML = '<div class="galeri"><div class="g-utama">' + (!a ? U.img('', 0) : a.jenis === 'video' ? '<video controls loop playsinline ' + (tenang ? '' : 'autoplay') + ' muted data-f="' + esc(a.f) + '" src="' + esc(U.video(a.f)) + '" ' + (a.poster ? 'poster="' + esc(U.foto(a.poster, 1000)) + '"' : '') + '></video>' : U.img(a.f, 1000, p.nama + ' ' + warna)) + '</div>' +
        (a && a.ai ? '<p class="redup kecil-t">' + (a.jenis === 'video' ? 'Video' : 'Foto') + ' ilustrasi dibuat dengan AI. Lihat juga foto asli barangnya.</p>' : '') +
        (m.length > 1 ? '<div class="g-kecil">' + m.map(function (y, i) { return '<button type="button" data-g="' + i + '" aria-pressed="' + (y === a) + '" aria-label="' + (y.jenis === 'video' ? 'Video' : 'Foto') + ' ' + (i + 1) + '">' + U.img(y.jenis === 'video' ? y.poster : y.f, 200) + (y.jenis === 'video' ? '<span class="pv">' + U.putar(20) + '</span>' : '') + '</button>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="tumpuk"><div class="baris rata"><span class="harga-b angka">' + (adaHarga() ? rp(x ? x.harga : hargaMin(p)) : 'Tanya harga') + '</span><span class="label ' + ST[x ? x.st : 'habis'][1] + '">' + (x ? ST[x.st][0] : 'Tidak ada') + '</span></div>' +
        '<div class="tumpuk rapat"><div><span class="redup">Warna:</span> <b class="tebal">' + esc(warna) + '</b></div><div class="chips">' + warnaKode(p).map(function (w) { return '<button type="button" class="chip wr" data-w="' + esc(w[0]) + '" aria-pressed="' + (w[0] === warna) + '"><i style="background:' + esc(w[1]) + '"></i>' + esc(w[0]) + '</button>'; }).join('') + '</div></div>' +
        '<div class="tumpuk rapat"><div><span class="redup">Ukuran:</span> <b class="tebal">' + esc(ukuran) + '</b></div><div class="chips">' + semuaUkuran.map(function (u) { var z = p.varian.filter(function (y) { return y.warna === warna && y.ukuran === u; })[0]; return '<button type="button" class="chip" data-u="' + esc(u) + '" aria-pressed="' + (u === ukuran) + '" ' + (z && z.st !== 'habis' ? '' : 'disabled') + '>' + esc(u) + '</button>'; }).join('') + '</div></div>' +
        (bisaPesan() ? '' : '<div class="baris" data-tanya>' + (D.toko.no_wa ? '<a class="tombol renggang" target="_blank" rel="noopener" href="https://wa.me/' + esc(D.toko.no_wa) + '?text=' + encodeURIComponent('Halo ' + D.toko.nama + ', saya mau tanya ' + p.nama + ' ' + ukuran + ', ' + warna) + '">' + ikon('wa') + 'Tanya lewat WhatsApp</a>' : '') + '</div>') + '<div class="baris"' + (bisaPesan() ? '' : ' hidden') + '><div class="jml"><button type="button" class="bulat" data-q="-1" aria-label="Kurangi">' + ikon('kurang') + '</button><b class="angka">' + qty + '</b><button type="button" class="bulat" data-q="1" aria-label="Tambah jumlah">' + ikon('plus') + '</button></div><button type="button" class="tombol renggang" data-beli ' + (x && x.st !== 'habis' ? '' : 'disabled') + '>' + (x && x.st !== 'habis' ? 'Ke keranjang' : 'Stok habis') + '</button><button type="button" class="bulat" style="width:48px;height:48px;border-radius:24px" data-bagi aria-label="Bagikan tautan">' + ikon('bagi') + '</button></div>' +
        '<div>' + (p.deskripsi ? '<p class="pra" style="padding-bottom:14px">' + esc(p.deskripsi) + '</p>' : '') + (p.bahan ? '<details open><summary>Bahan</summary><p>' + esc(p.bahan) + '</p></details>' : '') + (p.panduan ? '<details><summary>Panduan ukuran</summary><p class="pra">' + esc(p.panduan) + '</p></details>' : '') + '</div></div>';
    }
    kotak.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-g')) idx = +b.getAttribute('data-g');
      else if (b.hasAttribute('data-w')) { warna = b.getAttribute('data-w'); idx = 0; var ok = p.varian.filter(function (x) { return x.warna === warna && x.st !== 'habis'; }); if (!ok.some(function (x) { return x.ukuran === ukuran; }) && ok.length) ukuran = ok[0].ukuran; }
      else if (b.hasAttribute('data-u')) ukuran = b.getAttribute('data-u');
      else if (b.hasAttribute('data-q')) qty = Math.max(1, Math.min(50, qty + +b.getAttribute('data-q')));
      else if (b.hasAttribute('data-beli')) { var x = pilihan(); K.ubah(x.sku, (K.isi[x.sku] || 0) + qty); d.close(); U.toast(p.nama + ' masuk keranjang'); return; }
      else if (b.hasAttribute('data-bagi')) { var y = pilihan(), u = location.origin + jalur(p, y && y.sku); if (navigator.share) navigator.share({ title: p.nama, url: u }).catch(function () { }); else U.salin(u, 'Tautan tersalin'); return; }
      else return;
      lukis();
    });
    lukis();
  }

  /* ---------- Filter ---------- */
  function lembarSaring() {
    var uk = unik([].concat.apply([], D.produk.map(function (p) { return p.varian.map(function (v) { return v.ukuran; }); }))).sort(function (a, b) { return D.ukuran.indexOf(a) - D.ukuran.indexOf(b); }), wr = unik([].concat.apply([], D.produk.map(function (p) { return p.varian.map(function (v) { return v.warna; }); }))).sort();
    var T = Object.assign({}, S), grup = function (j, k, isi) { return '<div class="tumpuk rapat"><h3>' + j + '</h3><div class="chips">' + isi.map(function (x) { return '<button type="button" class="chip" data-k="' + k + '" data-v="' + esc(x[0]) + '" aria-pressed="' + (T[k] === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></div>'; };
    var d = U.Lembar.buka({ judul: 'Filter dan urutan', kaki: '<button type="button" class="tombol lembut" id="hps">Hapus filter</button><button type="button" class="tombol" id="pakai">Tampilkan</button>',
      isi: grup('Urutkan', 'urut', [['baru', 'Terbaru'], ['murah', 'Termurah'], ['laris', 'Terlaris']]) + grup('Ukuran', 'ukuran', uk.map(function (x) { return [x, x]; })) + grup('Warna', 'warna', wr.map(function (x) { return [x, x]; })) +
        '<div class="tumpuk rapat"><h3>Harga</h3><div class="duo tetap">' + U.medan('Dari', '<input type="text" inputmode="numeric" data-angka id="hmin" placeholder="0" value="' + U.ribu(T.min) + '">') + U.medan('Sampai', '<input type="text" inputmode="numeric" data-angka id="hmaks" placeholder="Bebas" value="' + U.ribu(T.maks) + '">') + '</div></div><label class="centang"><input type="checkbox" id="hada" ' + (T.ada ? 'checked' : '') + '>Hanya yang tersedia</label>' });
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-k')) { var k = b.getAttribute('data-k'), v = b.getAttribute('data-v'); T[k] = T[k] === v && k !== 'urut' ? '' : v; $$('[data-k="' + k + '"]', d).forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-v') === T[k]); }); }
      if (b.id === 'hps') { S.ukuran = S.warna = ''; S.min = S.maks = 0; S.ada = false; S.urut = 'baru'; d.close(); gambar(); }
      if (b.id === 'pakai') { T.min = U.angka($('#hmin', d).value); T.maks = U.angka($('#hmaks', d).value); T.ada = $('#hada', d).checked; S = T; d.close(); gambar(); }
    });
  }

  /* ---------- Keranjang dan pesanan ---------- */
  function keranjang() {
    var d = U.Lembar.buka({ judul: 'Keranjang', isi: '<div id="kisi"></div>', kaki: '<div id="kkaki" class="renggang"></div>' }), id = U.rid();
    function lukis() {
      var gr = D.toko.gratis, sisa = gr - K.total(), b = K.baris(), adaHabis = b.some(function (x) { return x.v.st === 'habis'; });
      $('#kisi', d).innerHTML = b.length ? b.map(function (x) { var f = x.p.media.filter(function (m) { return m.jenis === 'foto' && (!m.warna || m.warna === x.v.warna); })[0]; return '<div class="k-baris">' + U.img(f && f.f, 200, '', 'mini') + '<div class="renggang" style="min-width:0"><b class="tebal">' + esc(x.p.nama) + '</b><div class="redup kecil-t">' + esc(x.v.ukuran + ', ' + x.v.warna) + '</div><div class="kecil-t angka">' + (x.v.st === 'habis' ? '<span class="label s-merah">Habis</span>' : adaHarga() ? rp(x.v.harga) : '') + '</div></div><div class="jml"><button type="button" class="bulat" data-s="' + esc(x.v.sku) + '" data-q="-1" aria-label="Kurangi ' + esc(x.p.nama) + '">' + ikon(x.qty === 1 ? 'hapus' : 'kurang') + '</button><b class="angka">' + x.qty + '</b><button type="button" class="bulat" data-s="' + esc(x.v.sku) + '" data-q="1" aria-label="Tambah ' + esc(x.p.nama) + '">' + ikon('plus') + '</button></div></div>'; }).join('') : '<div class="kosong">' + ikon('jual', 34) + 'Keranjang masih kosong.</div>';
      $('#kkaki', d).innerHTML = b.length ? '<div class="tumpuk rapat">' + (adaHabis ? '<div class="kabar k-merah">' + ikon('info') + '<div>Hapus barang yang habis untuk melanjutkan.</div></div>' : '') + (gr && adaHarga() ? '<div class="kecil-t">' + (sisa > 0 ? 'Tambah ' + rp(sisa) + ' lagi untuk gratis ongkir.' : 'Belanja Anda sudah memenuhi syarat gratis ongkir.') + '<div class="maju" style="margin-top:6px"><u style="width:' + Math.min(100, Math.round(K.total() / gr * 100)) + '%;background:var(--hijau)"></u></div></div>' : '') + (!adaHarga() ? '' : '<div class="baris rata"><span>Total <span class="redup kecil-t">(belum termasuk ongkir)</span></span><b class="harga-b angka" style="font-size:22px">' + rp(K.total()) + '</b></div>') + '<button type="button" class="tombol penuh" id="pesan" ' + (adaHabis ? 'disabled' : '') + '>' + ikon('wa') + 'Pesan lewat WhatsApp</button></div>' : '<button type="button" class="tombol penuh lembut" data-tutup>Lihat katalog</button>';
    }
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-s')) { var s = b.getAttribute('data-s'); K.ubah(s, (K.isi[s] || 0) + +b.getAttribute('data-q')); lukis(); }
      if (b.id === 'pesan') {
        var peng = U.simpan.baca('sshub_pengunjung', null); if (!peng) { peng = U.rid(); U.simpan.tulis('sshub_pengunjung', peng); }
        U.kerja(b, API.panggil('toko.pesan', { rid: id, pengunjung: peng, landing: asal ? asal.landing : '', sumber: asal ? asal.sumber : '', items: K.baris().map(function (x) { return { sku: x.v.sku, qty: x.qty }; }) }), 'Menyiapkan pesanan…').then(function (r) { d.close(); K.isi = {}; K.simpan(); if (r.tagihan) { var l = pesananku().filter(function (x) { return x.no !== r.no; }); l.unshift({ no: r.no, kode: r.tagihan, tgl: U.hari() }); U.simpan.tulis('sshub_pesanan', l.slice(0, 12)); } selesai(r); }, function () { muat(true).then(function (x) { D = x; lukis(); }).catch(function () { }); });
      }
    });
    lukis();
  }
  function selesai(r) {
var t = r.toko || D.toko, tk = r.tagihan ? (CFG.kirim ? 'https://toko-anda.pages.dev' : location.origin) + '/tagihan/' + r.tagihan : '', H = adaHarga(), teks = t.pesan_wa.replace('{toko}', t.nama) + '\n\nKode: ' + r.no + '\n' + r.items.map(function (i) { return '- ' + i.nama + ' x' + i.qty + (H ? ' = ' + rp(i.qty * i.harga) : ''); }).join('\n') + (H ? '\n\nTotal: ' + rp(r.total) + ' (belum termasuk ongkir)' : '') + '\n\nNama:\nAlamat:' + (tk ? '\n\nTagihan: ' + tk : '');
    var d = U.Lembar.buka({ judul: 'Pesanan siap dikirim', kelas: 'kecil', isi: '<div style="text-align:center" class="tumpuk rapat"><span class="blob b-g" style="margin:0 auto;width:60px;height:60px">' + ikon('cek', 30) + '</span><p class="redup">Kode pesanan</p><p class="harga-b">' + esc(r.no) + '</p>' + (H ? '<p>Total <b class="tebal">' + rp(r.total) + '</b></p>' : '') + '</div>' +
      (t.no_wa ? '<a class="tombol penuh" target="_blank" rel="noopener" href="https://wa.me/' + esc(t.no_wa) + '?text=' + encodeURIComponent(teks) + '">' + ikon('wa') + 'Kirim ke WhatsApp toko</a><p class="redup kecil-t" style="text-align:center">WhatsApp akan terbuka dengan pesan yang sudah terisi. Tekan kirim agar toko menerima pesanan Anda.</p>'
        : '<div class="kabar k-kuning">' + ikon('info') + '<div>Nomor WhatsApp toko belum dipasang. Salin pesanan ini, lalu kirim ke kontak toko yang Anda punya.</div></div>') +
      '<button type="button" class="tombol lembut penuh" id="slin">' + ikon('salin') + 'Salin isi pesanan</button>' + (tk ? '<button type="button" class="tautan" id="ltg">Lihat tagihan dan cara bayar</button>' : '') });
    var lt = $('#ltg', d); if (lt) lt.onclick = function () { d.close(); ke('/tagihan/' + r.tagihan); };
    $('#slin', d).onclick = function () { U.salin(teks, 'Isi pesanan tersalin'); };
  }

  /* ---------- Mulai ---------- */
  function klik(e) {
    var b = e.target.closest('[data-a]'); if (!b || !el.contains(b)) return; var a = b.getAttribute('data-a'), id = b.getAttribute('data-id');
    if (a === 'beranda') { e.preventDefault(); S.q = ''; S.kat = 'Semua'; return ke('/'); } if (a === 'promo') return ke('/promo/' + id); if (a === 'tujuan') return tujuan(id); if (a === 'pesananku') return lembarPesanan(); if (publik) return;
    if (a === 'kat') { S.kat = id; gambar(); } else if (a === 'saring') lembarSaring(); else if (a === 'detail') detail(id); else if (a === 'keranjang') keranjang();
    else if (a === 'tambah') { K.ubah(id, (K.isi[id] || 0) + 1); U.toast('Masuk keranjang'); } else if (a === 'reset') { S.q = ''; S.kat = 'Semua'; S.ukuran = S.warna = ''; S.min = S.maks = 0; S.ada = false; gambar(); } else if (a === 'ulang') mulaiMuat();
  }
  function mulaiMuat() {
    /* Pengunjung yang pernah datang langsung melihat katalog terakhir, lalu diperbarui di latar */
    var lama = CFG.kirim ? null : U.simpan.baca('sshub_katalog', null);
    if (lama && lama.d && lama.d.produk && Date.now() - lama.t < 7 * 864e5) { D = lama.d; if (!publik) { document.title = D.toko.nama; gambar(); bukaProduk(); } segarkan(); return; }
    el.innerHTML = kepala() + '<div class="kerangka" style="height:210px"></div><div class="produk">' + Array(8).join('<div class="kerangka" style="aspect-ratio:1/1.5"></div>') + '</div>';
    muat().then(function (d) {
      D = d; if (!CFG.kirim) document.title = d.toko.nama; if (publik) return; gambar();
      bukaProduk();
    }, function (e) { el.innerHTML = kepala() + '<div class="kartu kosong">' + ikon('info', 34) + '<b class="tebal">Katalog belum bisa dibuka</b><br>' + esc(e.message) + '<br><button type="button" class="tombol" data-a="ulang">Coba lagi</button></div>'; });
  }
  function bukaProduk() { var m = !CFG.kirim && /^\/produk\/([a-z0-9-]+)\/?$/.exec(location.pathname), sku = new URLSearchParams(location.search).get('sku'); if (!m) return; if (D.produk.some(function (p) { return p.slug === m[1]; })) detail(m[1], sku); else API.panggil('toko.katalog', {}).then(function (d) { D = d; gambar(true); detail(m[1], sku); }, function () { detail(m[1], sku); }); }
  window.Toko = {
    mulai: function (wadah) {
      el = wadah; K.muat(); el.addEventListener('click', klik);
      el.addEventListener('input', function (e) { if (e.target.id === 'cari') { S.q = e.target.value; var sp = $('.spanduk', el); if (sp) sp.hidden = !!S.q; gambarDaftar(); } });
      asal = sesi('sshub_asal'); if (!CFG.kirim) window.addEventListener('popstate', function () { if ($('dialog[open]')) { $$('dialog[open]').forEach(function (d) { d.close(); }); } kini = location.pathname; rute(); });
      rute(); clearInterval(jam); jam = setInterval(function () { if (!publik) segarkan(); }, 45000);
    },
    ke: ke, berhenti: function () { clearInterval(jam); if (window.Publik) Publik.berhenti(); if (pantau) pantau.disconnect(); }
  };
})();
