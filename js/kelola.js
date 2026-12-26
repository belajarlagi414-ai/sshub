/* SSHub — kelola.js: masuk, kerangka panel, navigasi, pengolah foto, dan Dashboard. */
(function () {
  'use strict';
  var $ = U.$, $$ = U.$$, esc = U.esc, rp = U.rp, ikon = U.ikon, CFG = window.SSHUB, el, seq = 0;
  var Hal = {}, B = null, kini = { id: '', q: {}, def: null };
  var MENU = [['dashboard', 'Dashboard', 'dash', ['Owner', 'Creator', 'Sales']], ['produk', 'Katalog', 'katalog', ['Owner', 'Creator', 'Sales']], ['ai', 'AI Studio', 'ai', ['Owner', 'Creator']], ['penjualan', 'Penjualan', 'jual', ['Owner', 'Sales']], ['tagihan', 'Tagihan', 'tagihan', ['Owner', 'Sales']], ['pelanggan', 'Pelanggan', 'pelanggan', ['Owner', 'Sales']], ['promo', 'Promo', 'promo', ['Owner', 'Creator', 'Sales']], ['keuangan', 'Keuangan', 'dompet', ['Owner']], ['tim', 'Tim & Akses', 'tim', ['Owner']], ['pengaturan', 'Pengaturan', 'atur', ['Owner']]];
  var STATUS = { Menunggu: 's-kuning', Selesai: 's-hijau', Batal: 's-merah', Retur: 's-merah', tayang: 's-hijau', draf: 's-abu', arsip: 's-abu', menunggu: 's-kuning', disetujui: 's-hijau', ditolak: 's-merah', aktif: 's-hijau', nonaktif: 's-abu', 'Belum Bayar': 's-kuning', Terlambat: 's-merah', 'Menunggu Verifikasi': 's-biru', Lunas: 's-hijau', Antri: 's-abu', Terkirim: 's-hijau', Gagal: 's-merah', Berjalan: 's-biru', Dihentikan: 's-abu', Dibayar: 's-hijau', Dikirim: 's-biru' };
  var lencana = function (s, t) { return '<span class="label ' + (STATUS[s] || 's-kuning') + '">' + esc(t || s) + '</span>'; };
  var menuSaya = function () { return MENU.filter(function (m) { return B && m[3].indexOf(B.me.role) >= 0; }); };

  /* ---------- Alamat halaman: memakai #/… di browser, atau memori saat dijalankan sebagai demo ---------- */
  var alamat = CFG.kirim ? {
    v: '', fn: null, baca: function () { return this.v; }, tulis: function (t) { this.v = t; if (this.fn) this.fn(); }, diam: function (t) { this.v = t; },
    dengar: function (fn) { var S = this; S.fn = fn; document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (a) { e.preventDefault(); S.tulis(a.getAttribute('href')); } }); }
  } : {
    baca: function () { return location.hash; }, tulis: function (t) { location.hash = t; }, dengar: function (fn) { window.addEventListener('hashchange', fn); },
    diam: function (t) { try { history.replaceState(null, '', location.pathname + location.search + t); } catch (e) { } }
  };

  /* ---------- Masuk ---------- */
  function halMasuk(pesan) {
    kini = { id: '', q: {}, def: null }; B = null; Data.kosongkan();
    el.innerHTML = '<div class="masuk"><div class="gb"><img src="gambar/hero.jpg" alt=""></div><form><div class="merek" style="padding:0">' + U.logo(46) + '<div>SSHub<small>Kelola toko baju</small></div></div><h1>Masuk</h1>' + (pesan ? '<div class="kabar k-kuning">' + ikon('info') + '<div>' + esc(pesan) + '</div></div>' : '') +
      (API.siap() ? '' : '<div class="kabar k-merah">' + ikon('info') + '<div>Alamat server belum diisi. Tempel URL /exec di <b>js/config.js</b>, lalu unggah ulang.</div></div>') +
      U.medan('Username', '<input type="text" name="username" autocomplete="username" autocapitalize="none" required>') + U.medan('Sandi', '<input type="password" name="sandi" autocomplete="current-password" required>') + '<button class="tombol penuh">Masuk</button><p class="redup kecil-t">Lupa sandi? Minta Owner membuat sandi baru di menu Tim &amp; Akses.</p></form></div>';
    var f = $('form', el);
    f.onsubmit = function (e) {
      e.preventDefault(); var o = U.formObj(f); if (!CFG.kirim) o.asal = location.origin;
      U.kerja($('button', f), API.panggil('auth.login', o, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', {}], ['produk.list', {}]] }), 'Memeriksa…').then(function (r) { API.simpanToken(r.data.token); var b = r.sesudah && r.sesudah[0]; if (b && b.ok) mulaiPanel(b.data); else ambilBoot(); }, function () { });
    };
    if (!CFG.kirim && API.siap()) fetch(CFG.GAS_URL + '?w=1', { mode: 'no-cors' }).catch(function () { });      // bangunkan server selagi mengetik
    var u = $('input', f); if (matchMedia('(hover:hover)').matches) u.focus();
  }
  function ambilBoot() { return Data.ambil('auth.boot', {}).then(mulaiPanel, function (e) { if (e.code !== 'AUTH_REQUIRED') el.innerHTML = '<div class="kosong" style="padding-top:20vh">' + ikon('info', 34) + esc(e.message) + '<br><button type="button" class="tombol" onclick="location.reload()">Coba lagi</button></div>'; }); }
  function keluar() { API.simpanToken(''); Data.kosongkan(); try { sessionStorage.removeItem('sshub_boot'); } catch (e) { } alamat.tulis(''); halMasuk(); }
  function gantiSandi(wajib) {
    var d = U.Lembar.buka({ judul: wajib ? 'Buat sandi baru' : 'Ganti sandi', kelas: 'kecil', isi: (wajib ? '<p class="redup">Demi keamanan, ganti sandi awal sebelum memakai aplikasi.</p>' : '') + '<form class="tumpuk">' + U.medan('Sandi lama', '<input type="password" name="lama" autocomplete="current-password" required>') + U.medan('Sandi baru', '<input type="password" name="baru" autocomplete="new-password" required minlength="8">', 'Minimal 8 karakter, berisi huruf dan angka.') + '<button class="tombol penuh">Simpan sandi</button></form>', tutup: function () { if (wajib && B && B.me.wajibGanti) keluar(); } });
    $('form', d).onsubmit = function (e) { e.preventDefault(); U.kerja($('.tombol', d), API.panggil('auth.gantiSandi', U.formObj(this))).then(function (r) { API.simpanToken(r.token); B.me.wajibGanti = false; d.close(); U.toast('Sandi berhasil diganti'); Data.kosongkan(); ambilBoot(); }, function () { }); };
  }

  /* ---------- Kerangka ---------- */
  function mulaiPanel(b) {
    B = b; try { sessionStorage.setItem('sshub_boot', JSON.stringify(b)); } catch (e) { }
    if (!CFG.kirim) document.title = 'Kelola ' + b.toko.nama;
    el.innerHTML = '<div class="panel"><nav class="sisi" aria-label="Menu utama" id="sisi"></nav><header class="m-atas" id="matas"></header><main class="utama"><div class="h-atas" id="hatas"></div><div id="isi"></div></main><nav class="m-bawah" aria-label="Menu utama" id="mbawah"></nav></div>';
    gambarMenu(); if (b.me.wajibGanti) { gantiSandi(true); return; }
    tampil(); siapkanMenu(1200);
  }
  /* Data semua menu diambil lebih dulu di latar, sehingga menu yang dibuka berikutnya langsung tampil. */
  var tm; function siapkanMenu(ms) { clearTimeout(tm); tm = setTimeout(function () { if (!B || B.me.wajibGanti || document.hidden) return; Data.siapkan([].concat.apply([], menuSaya().map(function (m) { return Hal[m[0]] && Hal[m[0]].muat ? Hal[m[0]].muat({}) : []; })).slice(0, 20)); }, ms || 60); }
  Data.usai = function () { siapkanMenu(60); };
  function sapa() { var j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }
  function gambarMenu() {
    var n = { ai: B.lencana.ai, penjualan: B.lencana.jual, tagihan: B.lencana.tagihan, promo: B.lencana.promo }, m = menuSaya(), ln = function (id) { return n[id] ? '<span class="n" aria-label="' + n[id] + ' perlu ditindak">' + n[id] + '</span>' : ''; }, a = function (id) { return kini.id === id ? ' aria-current="page"' : ''; };
    var utama = m.filter(function (x) { return x[0] !== 'pengaturan'; }), lain = m.filter(function (x) { return x[0] === 'pengaturan'; }), item = function (x) { return '<a class="menu" href="#/' + x[0] + '"' + a(x[0]) + '>' + ikon(x[2]) + esc(x[1]) + ln(x[0]) + '</a>'; };
    var akun = '<button type="button" class="bulat bel" data-bel aria-label="Pemberitahuan' + (B.kabar.length ? ', ' + B.kabar.length + ' baru' : '') + '">' + ikon('bel') + (B.kabar.length ? '<u></u>' : '') + '</button><button type="button" class="akun" data-akun aria-label="Akun">' + esc(B.me.nama[0].toUpperCase()) + '</button>';
    $('#sisi').innerHTML = '<a class="merek" href="#/dashboard">' + U.logo(42, B.toko.logo) + '<div>' + esc(B.toko.nama) + '<small>Manajemen Toko</small></div></a>' + utama.map(item).join('') + '<hr>' + (CFG.kirim ? '' : '<a class="menu" href="/" target="_blank" rel="noopener">' + ikon('mata') + 'Lihat toko</a>') + lain.map(item).join('');
    $('#hatas').innerHTML = '<div>' + sapa() + ', <b>' + esc(B.me.nama) + '</b></div><div>' + akun + '</div>';
    $('#matas').innerHTML = U.logo(40, B.toko.logo) + '<div><b>' + esc(B.toko.nama) + '</b><small>' + esc(B.me.peran) + '</small></div>' + akun;
    var hp = m.slice(0, m.length > 5 ? 4 : 5), sisa = m.length > 5 ? m.slice(4).reduce(function (t, x) { return t + (n[x[0]] || 0); }, 0) : 0;
    $('#mbawah').innerHTML = hp.map(function (x) { return '<a href="#/' + x[0] + '"' + a(x[0]) + '>' + ikon(x[2], 23) + esc(x[1]) + ln(x[0]) + '</a>'; }).join('') + (m.length > 5 ? '<button type="button" data-lain' + (hp.some(function (x) { return x[0] === kini.id; }) ? '' : ' aria-current="page"') + '>' + ikon('baris', 23) + 'Lainnya' + (sisa ? '<span class="n">' + sisa + '</span>' : '') + '</button>' : '');
  }
  function lembarBel() { U.Lembar.buka({ judul: 'Pemberitahuan', kelas: 'kecil', isi: B.kabar.length ? '<div class="tumpuk rapat">' + B.kabar.map(function (k) { return '<a class="kotak-b" href="' + k.h + '" data-tutup style="color:inherit">' + U.blob(k.i, 'g', 40) + '<span>' + esc(k.t) + '</span>' + ikon('panah', 20) + '</a>'; }).join('') + '</div>' : '<div class="kosong">' + ikon('bel', 34) + 'Tidak ada yang perlu ditindak.</div>' }); }
  function lembarAkun() {
    var d = U.Lembar.buka({ judul: B.me.nama, kelas: 'kecil', isi: '<p class="redup">' + esc(B.me.peran) + ' · ' + esc(B.me.username) + '</p><div class="tumpuk rapat"><button type="button" class="menu" id="gs">' + ikon('kunci') + 'Ganti sandi</button>' + (CFG.kirim ? '' : '<a class="menu" href="/" target="_blank" rel="noopener">' + ikon('mata') + 'Lihat toko</a>') + (window.Pasang && Pasang.bisa() ? '<button type="button" class="menu" id="ps">' + ikon('hp') + 'Pasang aplikasi</button>' : '') + '<button type="button" class="menu" id="kl">' + ikon('keluar') + 'Keluar</button></div>' });
    $('#gs', d).onclick = function () { d.close(); gantiSandi(false); }; var ps = $('#ps', d); if (ps) ps.onclick = function () { d.close(); Pasang.mulai(); }; $('#kl', d).onclick = function () { d.close(); keluar(); };
  }
  function lembarLain() { var n = { tagihan: B.lencana.tagihan, promo: B.lencana.promo }; U.Lembar.buka({ judul: 'Menu lainnya', kelas: 'kecil', isi: '<div class="tumpuk rapat">' + menuSaya().slice(4).map(function (x) { return '<a class="menu" href="#/' + x[0] + '" data-tutup' + (kini.id === x[0] ? ' aria-current="page"' : '') + '>' + ikon(x[2]) + esc(x[1]) + (n[x[0]] ? '<span class="n">' + n[x[0]] + '</span>' : '') + '</a>'; }).join('') + '</div>' }); }

  /* ---------- Navigasi: data tersimpan tampil seketika, kerangka hanya bila lama ---------- */
  function bacaHash() { var h = alamat.baca().replace(/^#\/?/, '').split('?'), q = {}; new URLSearchParams(h[1] || '').forEach(function (v, k) { q[k] = v; }); return { id: h[0] || 'dashboard', q: q }; }
  function ke(id, q) { var s = new URLSearchParams(q || {}).toString(), t = '#/' + id + (s ? '?' + s : ''); if (alamat.baca() === t) tampil(); else alamat.tulis(t); }
  function tampil(diam) {
    if (!B || B.me.wajibGanti) return;
    var r = bacaHash(); if (!menuSaya().some(function (m) { return m[0] === r.id; }) || !Hal[r.id]) r = { id: 'dashboard', q: {} };
    var ganti = kini.id !== r.id, no = ++seq, def = Hal[r.id], isi = $('#isi'); kini = { id: r.id, q: r.q, def: def }; if (ganti) gambarMenu();
    var tunda = setTimeout(function () { if (no === seq && !diam) isi.innerHTML = '<div class="hal"><div class="kerangka" style="height:52px;max-width:300px"></div><div class="stats">' + Array(5).join('<div class="kerangka" style="height:132px"></div>') + '</div><div class="kerangka" style="height:260px"></div></div>'; }, 90);
    return Promise.all((def.muat ? def.muat(r.q) : []).map(function (x) { return Data.ambil(x[0], x[1]); })).then(function (d) {
      clearTimeout(tunda); if (no !== seq) return;
      var f = document.activeElement, fid = diam && f && f.id && isi.contains(f) ? f.id : null, pos = fid && f.selectionStart, gul = window.scrollY;
      isi.innerHTML = '<div class="hal' + (ganti ? ' baru' : '') + '">' + def.gambar(d, r.q) + '</div>'; if (def.siap) def.siap(isi, d, r.q); U.tengah(isi);
      if (fid && document.getElementById(fid)) { f = document.getElementById(fid); f.focus(); try { f.setSelectionRange(pos, pos); } catch (e) { } }
      if (ganti && !diam) window.scrollTo(0, 0); else window.scrollTo(0, gul);
    }, function (e) { clearTimeout(tunda); if (no !== seq || e.code === 'AUTH_REQUIRED') return; isi.innerHTML = '<div class="kartu kosong">' + ikon('info', 34) + esc(e.message) + '<br><button type="button" class="tombol" data-a="muat-ulang">Coba lagi</button></div>'; });
  }
  Data.berubah = function (k) { if (!B || !kini.def || kini.def.tahan || $('dialog[open]')) return; if (kini.def.muat && kini.def.muat(kini.q).some(function (x) { return Data.k(x[0], x[1]) === k; })) tampil(true); };
  /* Kirim perubahan, sekaligus mengambil data halaman ini yang terbaru dalam satu perjalanan */
  function kirim(btn, aksi, p, o) {
    o = o || {}; var ses = [['auth.boot', {}]].concat(kini.def && kini.def.muat ? kini.def.muat(kini.q) : []).slice(0, 6);
    return U.kerja(btn, API.panggil(aksi, p, { sesudah: o.tanpaSesudah ? null : ses, lengkap: true, batas: o.batas }), o.teks).then(function (r) { var b = r.sesudah && r.sesudah[0]; if (b && b.ok) { B = b.data; gambarMenu(); } if (!o.tanpaSesudah) setTimeout(function () { tampil(true); }, 0); return r.data; });
  }
  /* Perubahan yang langsung terlihat: layar berubah dulu, server menyusul. Bila ditolak, layar kembali seperti semula. */
  var antrian = Promise.resolve();
  function cepat(aksi, p, ubah, pesan) {
    var pulih = ubah.map(function (u) { return Data.ubah(u[0], u[1], u[2]); }); Data.tunda++; tampil(true); if (pesan) U.toast(pesan);
    antrian = antrian.then(function () {
      var ses = [['auth.boot', {}]].concat(kini.def && kini.def.muat ? kini.def.muat(kini.q) : []).slice(0, 6);
      return API.panggil(aksi, p, { sesudah: ses, lengkap: true, diam: true }).then(function (r) { Data.tunda--; var b = r.sesudah && r.sesudah[0]; if (b && b.ok && B) { B = b.data; gambarMenu(); } if (!Data.tunda && !$('dialog[open]')) tampil(true); }, function (e) { Data.tunda--; pulih.forEach(function (f) { f(); }); if (!B) return; tampil(true); U.toast('Belum tersimpan. ' + e.message, 'salah'); });
    });
    return antrian;
  }
  API.sesiHabis = function (m) { if (!B && !$('.panel', el)) { API.simpanToken(''); halMasuk(m); return; } $$('dialog[open]').forEach(function (d) { d.close(); }); API.simpanToken(''); halMasuk(m); };

  /* ---------- Pengolah foto: diperkecil dan dipotong di browser sebelum dikirim ---------- */
  var Gambar = {
    rasio: { 'Asli': 0, '3:4': 3 / 4, '1:1': 1, '9:16': 9 / 16, '16:9': 16 / 9 },
    b64: function (blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = function () { no(new Error('Berkas tidak bisa dibaca.')); }; r.readAsDataURL(blob); }); },
    buka: function (file) { return new Promise(function (ok, no) { var i = new Image(), u = URL.createObjectURL(file); i.onload = function () { ok(i); }; i.onerror = function () { URL.revokeObjectURL(u); no(new Error('Foto "' + file.name + '" tidak bisa dibuka. Pakai JPG, PNG, atau WebP.')); }; i.src = u; }); },
    siapkan: function (file, o) {
      o = o || {}; var S = this;
      return this.buka(file).then(function (i) {
        var w = i.naturalWidth, h = i.naturalHeight, r = S.rasio[o.rasio] || 0, sw = w, sh = h, f = o.fokus === undefined ? .5 : o.fokus;
        if (r) { if (w / h > r) sw = h * r; else sh = w / r; }
        var k = Math.min(1, (o.maks || (B && B.pilihan.ai_ukuran) || 1600) / Math.max(sw, sh)), c = document.createElement('canvas'); c.width = Math.round(sw * k); c.height = Math.round(sh * k);
        var x = c.getContext('2d'); x.drawImage(i, (w - sw) * f, (h - sh) * f, sw, sh, 0, 0, c.width, c.height); URL.revokeObjectURL(i.src);
        if (o.tanda) { var z = Math.max(12, Math.round(c.width / 34)); x.font = '600 ' + z + 'px Inter, sans-serif'; x.textAlign = 'right'; x.textBaseline = 'bottom'; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = z / 3; x.fillStyle = 'rgba(255,255,255,.88)'; x.fillText(o.tanda, c.width - z * .8, c.height - z * .7); x.shadowBlur = 0; }
        var bening = /png|webp/.test(file.type) && x.getImageData(0, 0, 1, 1).data[3] < 250;             // foto tanpa latar tetap bening
        return new Promise(function (ok) { c.toBlob(ok, bening ? 'image/png' : 'image/jpeg', .87); }).then(function (b) { return S.b64(b).then(function (d) { return { data: d, mime: b.type, rasio: S.namaRasio(c.width / c.height) }; }); });
      });
    },
    namaRasio: function (r) { var s = 'Lain', b = .03, R = this.rasio; Object.keys(R).forEach(function (k) { if (R[k] && Math.abs(R[k] - r) < b) { s = k; b = Math.abs(R[k] - r); } }); return s; },
    poster: function (file) { return new Promise(function (ok) { var v = document.createElement('video'), u = URL.createObjectURL(file), sudah = false, beres = function (d, r) { if (sudah) return; sudah = true; URL.revokeObjectURL(u); ok({ data: d, rasio: r }); }; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = function () { v.currentTime = Math.min(.6, (v.duration || 1) / 2); }; v.onseeked = function () { try { var k = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); beres(c.toDataURL('image/jpeg', .82).split(',')[1], Gambar.namaRasio(c.width / c.height)); } catch (e) { beres('', 'Lain'); } }; v.onerror = function () { beres('', 'Lain'); }; setTimeout(function () { beres('', 'Lain'); }, 9000); v.src = u; }); },
    video: function (file) { if (file.type !== 'video/mp4') return Promise.reject(new Error('Video harus berformat MP4.')); if (file.size > 25 * 1048576) return Promise.reject(new Error('Video "' + file.name + '" lebih dari 25 MB.')); return Promise.all([this.b64(file), this.poster(file)]).then(function (h) { return { data: h[0], mime: 'video/mp4', poster: h[1].data, rasio: h[1].rasio }; }); }
  };

  /* ---------- Potongan tampilan bersama ---------- */
  var kepala = function (judul, ket, aksi) { return '<header class="h-kepala"><div><h1>' + judul + '</h1>' + (ket ? '<p>' + ket + '</p>' : '') + '</div>' + (aksi ? '<div class="baris">' + aksi + '</div>' : '') + '</header>'; };
  var ubin = function (i, w, k, v, ket) { return '<div class="stat t-' + w + '"><div class="atas"><span class="k">' + k + '</span>' + U.blob(i, w, 40) + '</div><b class="angka">' + v + '</b>' + (ket ? '<small>' + ket + '</small>' : '') + '</div>'; };
  var stat = function (i, w, v, k, target, nilai, ket) { var p = target > 0 ? Math.max(0, Math.round(nilai / target * 100)) : null; return '<div class="stat t-' + w + '"><div class="atas">' + U.blob(i, w, 40) + '<span class="persen">' + (p === null ? '' : p + '%') + '</span></div><b class="angka">' + v + '</b><span class="k">' + k + '</span>' + (ket ? '<small>' + ket + '</small>' : '') + (p === null ? '' : '<div class="maju" role="img" aria-label="' + p + ' persen dari target"><u style="width:' + Math.min(100, p) + '%;background:var(--' + w + '4)"></u></div>') + '</div>'; };
  var tab = function (l, pilih, label) { return '<div class="chips geser" role="group" aria-label="' + (label || 'Bagian') + '">' + l.filter(Boolean).map(function (x) { return '<button type="button" class="chip" data-a="tab" data-id="' + x[0] + '" aria-pressed="' + (pilih === x[0]) + '">' + x[1] + (x[2] ? '<b>' + x[2] + '</b>' : '') + '</button>'; }).join('') + '</div>'; };
  var saklar = function (nama, judul, ket, nyala) { return '<label class="atur-b"><span>' + judul + (ket ? '<small>' + ket + '</small>' : '') + '</span><input type="checkbox" class="saklar" role="switch" name="' + nama + '"' + (nyala ? ' checked' : '') + '></label>'; };
  var banding = function (a, b) { if (!b) return a ? 'Minggu lalu belum ada' : 'Belum ada data'; var p = Math.round((a - b) / Math.abs(b) * 100); return p === 0 ? 'Sama dengan minggu lalu' : (p > 0 ? 'Naik ' : 'Turun ') + Math.abs(p) + '% dari minggu lalu'; };
  var donat = function (p, s) { var k = 414.7, n = Math.min(100, Math.max(0, p)) / 100 * k; return '<div class="donat" style="width:' + s + 'px;height:' + s + 'px"><svg width="' + s + '" height="' + s + '" viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="68" fill="none" stroke="#E3F1E6" stroke-width="15"/>' + (n ? '<circle cx="80" cy="80" r="68" fill="none" stroke="#2F6B4A" stroke-width="15" stroke-linecap="round" stroke-dasharray="' + (n * 1.03).toFixed(1) + ' ' + k * 1.03 + '" transform="rotate(-90 80 80)"/>' : '') + '</svg><b class="angka" style="font-size:' + Math.round(s / 5) + 'px">' + p + '%</b></div>'; };

  /* ---------- Dashboard ---------- */
  var cepatA = function (a) { return '<div class="cepat">' + a.map(function (x) { return '<a class="t-' + x[2] + '" href="#/' + x[3] + '">' + ikon(x[0], 21) + '<span>' + x[1] + '</span></a>'; }).join('') + '</div>'; };
  var hero = function (n) { var tinjau = n && B.me.role === 'Owner'; return '<section class="hero"><img src="gambar/hero.jpg" alt=""><div><span class="cap">' + ikon('ai', 16) + 'AI Studio</span><h2>' + (n ? n + ' foto menunggu persetujuan.' : 'Ubah foto baju menjadi foto model.') + '</h2><p>' + (n ? 'Hasil pemotretan katalog siap ditinjau sebelum diterbitkan.' : 'Prompt disusun otomatis. Anda tinggal membuat gambarnya di Flow atau Gemini, lalu unggah di sini.') + '</p></div><a class="tombol" href="#/ai' + (tinjau ? '?tab=setuju' : '?tab=buat') + '">' + (tinjau ? 'Tinjau sekarang' : 'Buka AI Studio') + '</a></section>'; };
  var barisKartu = function (kiri, kanan, tautan) { return '<a class="atur-b" style="color:inherit" href="' + tautan + '"><span>' + kiri + '</span>' + kanan + '</a>'; };
  Hal.dashboard = {
    muat: function () { return [['dash.data', {}]]; },
    gambar: function (h) {
      var d = h[0], r = d.role;
      if (r === 'Creator') return '<h1 class="tak-terlihat">Dashboard</h1><div class="dua"><div class="tumpuk" style="gap:24px">' + hero(d.menungguFoto) + '<div class="stats">' + stat('katalog', 'g', d.jumlahProduk, 'Produk aktif') + stat('kamera', 'o', d.tanpaFoto.length, 'Tanpa foto') + stat('jam', 'b', d.menungguFoto, 'Menunggu Owner') + stat('cek', 'p', d.disetujui, 'Disetujui minggu ini') + '</div>' + (d.ditolak.length ? '<section class="kartu tumpuk rapat"><h2>Perlu dibuat ulang</h2>' + d.ditolak.map(function (m) { return '<div class="atur-b">' + U.img(m.jenis === 'video' ? m.poster : m.f, 200, '', 'mini') + '<span>' + esc(m.nama) + '<small>' + esc(m.alasan) + '</small></span></div>'; }).join('') + '</section>' : '') + '</div><div class="tumpuk" style="gap:20px"><section class="kartu tumpuk"><h2>Aksi cepat</h2>' + cepatA([['ai', 'Buat foto AI', 'o', 'ai?tab=buat'], ['katalog', 'Tulis deskripsi', 'g', 'produk'], ['promo', 'Buat halaman promo', 'b', 'promo'], ['kamera', 'Unggah foto asli', 'p', 'produk']]) + '</section>' + (d.tanpaFoto.length ? '<section class="kartu tumpuk rapat"><h2>Perlu foto</h2><div>' + d.tanpaFoto.slice(0, 6).map(function (p) { return barisKartu(esc(p.nama), ikon('panah', 20), '#/produk?buka=' + p.id); }).join('') + '</div></section>' : '') + '</div></div>';
      var m = d.minggu, owner = r === 'Owner', t = d.target || {}, p = d.omzetBulan !== undefined && t.bulan ? Math.round(d.omzetBulan / t.bulan * 100) : 0, jalur = d.hariBulan ? d.hariBulan[0] / d.hariBulan[1] * 100 : 0;
      var kabar = '';
      if (d.buktiAntre) kabar += '<div class="kabar k-hijau">' + ikon('tagihan') + '<div>' + d.buktiAntre + ' bukti transfer perlu diperiksa. <a href="#/tagihan">Periksa sekarang</a></div></div>';
      if (owner && d.permintaan) kabar += '<div class="kabar k-merah">' + ikon('info') + '<div>' + d.permintaan + ' permintaan batal atau retur perlu keputusan. <a href="#/penjualan?status=Permintaan">Lihat</a></div></div>';
      if (owner && !d.jumlahProduk) kabar += '<div class="kabar k-hijau">' + ikon('info') + '<div>Toko Anda masih kosong. <a href="#/produk?baru=1">Tambah produk pertama</a></div></div>';
      if (owner && !d.adaWa) kabar += '<div class="kabar k-kuning">' + ikon('wa') + '<div>Nomor WhatsApp toko belum diisi, jadi pengunjung belum bisa mengirim pesanan langsung. <a href="#/pengaturan">Isi sekarang</a></div></div>';
      if (owner && m.tanpaHpp) kabar += '<div class="kabar k-kuning">' + ikon('info') + '<div>' + m.tanpaHpp + ' barang terjual tanpa HPP, jadi laba minggu ini terlihat lebih besar dari sebenarnya. <a href="#/produk?saring=hpp">Lengkapi HPP</a></div></div>';
      var stats = '<div class="stats">' + stat('dompet', 'g', U.ringkas(m.omzet), 'Omzet', t.omzet, m.omzet, banding(m.omzet, m.omzetLalu)) + (owner ? stat('tren', 'b', U.ringkas(m.laba), 'Laba bersih', t.laba, m.laba, banding(m.laba, m.labaLalu)) : stat('jam', 'b', d.menunggu, 'Menunggu bayar', 0, 0, d.menunggu ? 'Kirim tagihannya' : 'Semua beres')) + stat('jual', 'o', m.pesanan, 'Pesanan', t.pesanan, m.pesanan, banding(m.pesanan, m.pesananLalu)) + stat('cek', 'p', d.stok.total - d.stok.tipis, 'Varian stok aman', d.stok.total, d.stok.total - d.stok.tipis, 'Dari ' + d.stok.total + ' varian') + '</div>';
      var laris = d.terlaris.length ? '<div class="kisi" style="--min:180px;gap:16px">' + d.terlaris.map(function (x) { return '<a class="laris" href="#/produk?buka=' + x.id + '">' + U.img(x.f, 500, x.nama) + '<div><b>' + esc(x.nama) + '</b><span class="baris rata kecil-t"><span class="tebal angka" style="color:var(--hijau)">' + rp(x.harga) + '</span><span class="redup">' + x.qty + ' terjual</span></span></div></a>'; }).join('') + '</div>' : '<div class="kartu redup">Belum ada penjualan dalam 30 hari terakhir.</div>';
      return '<h1 class="tak-terlihat">Dashboard</h1>' + (kabar ? '<div class="tumpuk rapat">' + kabar + '</div>' : '') + '<div class="dua"><div class="tumpuk" style="gap:24px">' + (owner ? hero(d.menungguFoto) : '') + '<section class="tumpuk" style="gap:14px"><div class="judul"><h2>Ringkasan minggu ini</h2>' + (owner ? '<a href="#/pengaturan?tab=toko">Atur target</a>' : '') + '</div>' + stats + '</section><section class="tumpuk" style="gap:14px"><div class="judul"><h2>Produk terlaris</h2><a href="#/produk">Lihat semua</a></div>' + laris + '</section></div>' +
        '<div class="tumpuk" style="gap:20px">' + (owner ? '<section class="kartu baris" style="gap:20px;flex-wrap:nowrap">' + (t.bulan ? donat(p, 96) : U.blob('tren', 'g', 60)) + '<div class="renggang"><h2>Target bulan ini</h2><p class="redup kecil-t" style="margin-top:6px">' + (t.bulan ? 'Omzet <b class="tebal" style="color:var(--tinta)">' + U.ringkas(d.omzetBulan) + '</b> dari target ' + U.ringkas(t.bulan) + '. ' + (p >= 100 ? 'Target tercapai.' : p >= jalur - 5 ? 'Sesuai jalur.' : 'Perlu dikejar.') : 'Omzet bulan ini ' + U.ringkas(d.omzetBulan) + '. <a href="#/pengaturan?tab=toko">Pasang target</a>') + '</p></div></section>' : '') +
        '<section class="kartu tumpuk"><h2>Aksi cepat</h2>' + cepatA(owner ? [['plus', 'Tambah produk', 'g', 'produk?baru=1'], ['jual', 'Catat penjualan', 'b', 'penjualan?baru=1'], ['ai', 'Buat foto AI', 'o', 'ai?tab=buat'], ['dompet', 'Catat pengeluaran', 'p', 'keuangan?keluar=1']] : [['jual', 'Catat penjualan', 'b', 'penjualan?baru=1'], ['tagihan', 'Kirim tagihan', 'g', 'tagihan'], ['kotak', 'Isi stok', 'o', 'produk?saring=tipis'], ['unggah', 'Impor CSV', 'p', 'penjualan?impor=1']]) + '</section>' +
        '<section class="kartu tumpuk rapat"><div class="judul"><h2>Pesanan terbaru</h2><a href="#/penjualan">Semua</a></div>' + (d.pesanan.length ? '<div>' + d.pesanan.slice(0, 4).map(function (x) { return barisKartu(esc(x.no) + (x.pelanggan ? ' · ' + esc(x.pelanggan) : '') + '<small>' + esc(x.nama) + ' · ' + rp(x.total) + '</small>', lencana(x.status), '#/penjualan?buka=' + encodeURIComponent(x.no)); }).join('') + '</div>' : '<p class="redup">Belum ada pesanan.</p>') + '</section>' +
        (d.stok.tipis ? '<section class="kartu tumpuk rapat"><div class="judul"><h2>Stok menipis</h2><a href="#/produk?saring=tipis">Isi stok</a></div><div>' + d.stok.daftar.slice(0, 5).map(function (v) { return '<div class="atur-b"><span>' + esc(v.nama) + '<small>' + esc(v.ukuran + ' · ' + v.warna) + '</small></span><span class="label ' + (v.stok ? 's-kuning">Sisa ' + v.stok : 's-merah">Habis') + '</span></div>'; }).join('') + '</div></section>' : '') + '</div></div>';
    }
  };

  /* ---------- Mulai ---------- */
  function klik(e) {
    var t = e.target; if (!t.closest || !B) return;
    if (t.closest('[data-bel]')) return lembarBel(); if (t.closest('[data-akun]')) return lembarAkun(); if (t.closest('[data-lain]')) return lembarLain();
    var b = t.closest('[data-a]'); if (!b || !el.contains(b)) return; var a = b.getAttribute('data-a');
    if (a === 'muat-ulang') return tampil(); var f = kini.def && kini.def.aksi && kini.def.aksi[a]; if (f) f(b, b.getAttribute('data-id'), e);
  }
  window.Kelola = {
    mulai: function (wadah) {
      el = wadah; el.addEventListener('click', klik); alamat.dengar(function () { if (B && !B.me.wajibGanti) tampil(); });
      ['pointerover', 'touchstart'].forEach(function (ev) { el.addEventListener(ev, function (e) { var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !B) return; var id = a.getAttribute('href').slice(2).split('?')[0], d = Hal[id]; if (d && d.muat && id !== kini.id && menuSaya().some(function (m) { return m[0] === id; })) Data.siapkan(d.muat({})); }, { passive: true }); });
      API.token = U.simpan.baca('sshub_token', '') || '';
      if (!API.token) return halMasuk();
      var lama = null; try { lama = JSON.parse(sessionStorage.getItem('sshub_boot')); } catch (e) { }
      if (lama && !lama.me.wajibGanti) { Data.pulihkan(); mulaiPanel(lama); API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (JSON.stringify(b) !== JSON.stringify(B)) { B = b; gambarMenu(); } }).catch(function () { }); }
      else { el.innerHTML = '<div class="kosong" style="padding-top:30vh">Membuka…</div>'; ambilBoot(); }
    },
    keluar: keluar, masukSebagai: function (t) { API.simpanToken(t); Data.kosongkan(); B = null; kini.id = ''; alamat.diam('#/dashboard'); ambilBoot(); }
  };
  /* Pilihan sekali pakai di alamat (?baru=1, ?buka=…) dihapus setelah dijalankan */
  function bersihQ(sisa) { kini.q = sisa || {}; var s = new URLSearchParams(kini.q).toString(); alamat.diam('#/' + kini.id + (s ? '?' + s : '')); }
  window.K = { bersihQ: bersihQ, Hal: Hal, get B() { return B; }, ke: ke, tampil: tampil, kirim: kirim, lencana: lencana, Gambar: Gambar, kepala: kepala, stat: stat, ubin: ubin, tab: tab, saklar: saklar, donat: donat, cepat: cepat };
})();
