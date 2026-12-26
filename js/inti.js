/* SSHub — inti.js: koneksi server, cache data, dan alat tampilan bersama. */
(function () {
  'use strict';
  var CFG = window.SSHUB = window.SSHUB || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rp = function (n) { n = Math.round(+n || 0); return (n < 0 ? '-' : '') + 'Rp' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var ringkas = function (n) {
    n = Math.round(+n || 0); var a = Math.abs(n), s = n < 0 ? '-' : '', f = function (x) { return (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10).toString().replace('.', ','); };
    return s + 'Rp' + (a >= 1e9 ? f(a / 1e9) + ' M' : a >= 1e6 ? f(a / 1e6) + ' jt' : a >= 1e4 ? f(a / 1e3) + ' rb' : String(a).replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
  };
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var tgl = function (s) { var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(s || ''); return m ? (m[3] ? +m[3] + ' ' : '') + BLN[+m[2] - 1] + ' ' + m[1] : '-'; };
  var hari = function (d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  var geser = function (s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return hari(d); };
  var rid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); };
  var jeda = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  var debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; };
  var simpan = { baca: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, tulis: function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

  /* ---------- Ikon garis ---------- */
  var IK = {
    dash: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>', katalog: '<path d="M9 4 4 7 2.8 12l3.4 1V20h11.6v-7l3.4-1L20 7l-5-3c-1 2.6-5 2.6-6 0z"/>',
    ai: '<path d="M11 4c.7 4.8 2.2 6.3 7 7-4.8.7-6.3 2.2-7 7-.7-4.8-2.2-6.3-7-7 4.8-.7 6.3-2.2 7-7z"/><path d="M19 3v3M17.5 4.5h3M19 17v3M17.5 18.5h3"/>', jual: '<path d="M5.5 8h13l1 12h-15z"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
    uang: '<path d="M5 20v-6M12 20V5M19 20v-9M3 20h18"/>', tim: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c0-3.6 2.5-5.5 6-5.5s6 1.9 6 5.5M16 5.6a3 3 0 0 1 0 5.7M17.5 14.3c2.2.6 3.5 2.3 3.5 5.2"/>',
    atur: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>', cari: '<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4 4"/>',
    dompet: '<path d="M4 7.5h14.5A1.5 1.5 0 0 1 20 9v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18V6.5A1.5 1.5 0 0 1 5.5 5H17M16 13.5h.1"/>', kotak: '<path d="M12 3.5 4.5 7.3v9.4l7.5 3.8 7.5-3.8V7.3zM4.5 7.3l7.5 3.8 7.5-3.8M12 11.1v9.4"/>',
    tren: '<path d="M4 16.5 9.5 11l3.5 3.5L20 7.5M15.5 7.5H20V12"/>', plus: '<path d="M12 5v14M5 12h14"/>', kurang: '<path d="M5 12h14"/>', kamera: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.3"/>', panah: '<path d="M5 12h14M13 6l6 6-6 6"/>', kembali: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    unduh: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>', unggah: '<path d="M12 16V5M7.5 9 12 4.5 16.5 9M5 20h14"/>', tutup: '<path d="M6 6l12 12M18 6 6 18"/>', cek: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', hapus: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5"/>',
    salin: '<rect x="8" y="8" width="11" height="12" rx="2"/><path d="M15 5H7a2 2 0 0 0-2 2v9"/>', saring: '<path d="M4 7h16M7 12h10M10 17h4"/>', bagi: '<circle cx="6" cy="12" r="2.3"/><circle cx="17" cy="6" r="2.3"/><circle cx="17" cy="18" r="2.3"/><path d="m8 11 7-4M8 13l7 4"/>', wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8.3 18.9z"/><path d="M9 9c0 3.5 2.5 6 6 6l.8-1.7-2-1-1 .9c-1-.4-1.7-1.1-2.1-2.1l.9-1-1-2z"/>',
    keluar: '<path d="M14 4H6v16h8M10 12h11M17.5 8.5 21 12l-3.5 3.5"/>', bintang: '<path d="m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.7-5 2.7 1.1-5.5L4 9.7 9.6 9z"/>', segar: '<path d="M19 12a7 7 0 1 1-2-4.9L19 9M19 4.5V9h-4.5"/>', ubah: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', mata: '<path d="M3 12c3-5 6-7 9-7s6 2 9 7c-3 5-6 7-9 7s-6-2-9-7z"/><circle cx="12" cy="12" r="2.8"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.1"/>',
    tagihan: '<path d="M6 3.5h12V20l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3L6 20z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>', pelanggan: '<path d="M4.5 19.5V6A1.5 1.5 0 0 1 6 4.5h11A1.5 1.5 0 0 1 18.5 6v12a1.5 1.5 0 0 1-1.5 1.5zM7.5 4.5v15M21 8v2M21 13v2"/><circle cx="13" cy="10" r="1.9"/><path d="M9.8 15.8c0-1.700 1.300-2.500 3.200-2.500s3.200.8 3.200 2.500"/>', promo: '<path d="M4 10v4h3l8 4.500v-13L7 10zM18 9.500a3.500 3.500 0 0 1 0 5M7 14l1.200 5.500h2.600L9.700 15.300"/>',
    bel: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>', truk: '<path d="M3 6.500h11V16H3zM14 10h3.500L21 13.500V16h-7z"/><circle cx="7" cy="17.500" r="1.900"/><circle cx="17" cy="17.500" r="1.900"/>', titik: '<path d="M6 12h.1M12 12h.1M18 12h.1" stroke-width="3"/>', kisi: '<path d="M4.500 4.500h6v6h-6zM13.500 4.500h6v6h-6zM4.500 13.500h6v6h-6zM13.500 13.500h6v6h-6z"/>', baris: '<path d="M5 6.500h14M5 12h14M5 17.500h14"/>',
    studio: '<circle cx="12" cy="12" r="3.800"/><path d="M12 3.500v2M12 18.500v2M3.500 12h2M18.500 12h2M6 6l1.400 1.400M16.600 16.600 18 18M6 18l1.400-1.400M16.600 7.400 18 6"/>', taman: '<path d="M12 21v-7M12 3.500 6.500 11H9l-4 5.500h14L15 11h2.500z"/>', kayu: '<path d="M5.500 11V8A2.500 2.500 0 0 1 8 5.500h8A2.500 2.500 0 0 1 18.500 8v3M3.500 12.500a1.800 1.800 0 0 1 3.500 0V15h10v-2.500a1.800 1.800 0 0 1 3.500 0V18h-17zM6 18v2M18 18v2"/>', manekin: '<path d="M10.500 3.500h3v2.200c2.500.5 3.800 1.800 3.500 4.300-.2 2-1.500 2.500-1.500 4.500h-7c0-2-1.300-2.500-1.500-4.500-.3-2.500 1-3.800 3.500-4.300zM12 14.500V20M8.500 20.500h7"/>',
    bank: '<path d="M4 9.500 12 4.500l8 5zM5.500 9.500V17M10 9.500V17M14 9.500V17M18.500 9.500V17M4 19.500h16"/>', toko: '<path d="M4.500 9.500 6 4.500h12l1.500 5M5.500 11v8.500h13V11M4.500 9.500a2.500 2.500 0 0 0 5 0 2.500 2.500 0 0 0 5 0 2.500 2.500 0 0 0 5 0M10 19.500v-5h4v5"/>', kunci: '<rect x="5.500" y="10.500" width="13" height="9" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>', naik: '<path d="m6 14.500 6-6 6 6"/>', turun: '<path d="m6 9.500 6 6 6-6"/>', hp: '<rect x="7" y="3.500" width="10" height="17" rx="2.200"/><path d="M11 17.800h2"/>', laptop: '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M3 18.500h18"/>', jam: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', orang: '<circle cx="12" cy="8.500" r="3.500"/><path d="M5.500 20c0-3.700 2.600-5.700 6.500-5.700s6.500 2 6.500 5.700"/>', alih: '<path d="M4 8.500h14M14.500 5 18 8.500 14.500 12M20 15.500H6M9.500 12 6 15.500 9.500 19"/>', surat: '<path d="M4 6h16v12H4z"/><path d="m4.500 7 7.500 6 7.500-6"/>', tautan: '<path d="M10 14a3.500 3.500 0 0 0 5 0l3-3a3.500 3.500 0 0 0-5-5l-1 1M14 10a3.500 3.500 0 0 0-5 0l-3 3a3.500 3.500 0 0 0 5 5l1-1"/>'
  };
  var ikon = function (n, s) { s = s || 22; return '<svg class="ik" aria-hidden="true" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + IK[n] + '</svg>'; };
  var putar = function (s) { return '<svg aria-hidden="true" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 5.5v13l10.5-6.5z"/></svg>'; };
  var logo = function (s, f) { return f ? '<img class="logo-t" alt="Logo toko" style="width:' + s + 'px;height:' + s + 'px" src="' + esc(foto(f, 200)) + '" data-f="' + esc(f) + '" data-w="200">' : '<svg role="img" aria-label="Logo" width="' + s + '" height="' + s + '" viewBox="0 0 48 48" style="flex:none"><circle cx="24" cy="24" r="24" fill="#DCEBDC"/><g fill="none" stroke="#2F5F45" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M24 23v-2.5c0-2 3-2.3 3-5a3.2 3.2 0 0 0-6.2-1.1"/><path d="M24 23 10.8 31.6c-1.7 1.2-1 3.4 1 3.4h24.4c2 0 2.7-2.2 1-3.4z"/></g><path d="M27.2 14.5c1.2-4.7 4.8-6.7 9.8-6.3.2 5-3.3 8.4-8.2 7.8z" fill="#2F5F45"/></svg>'; };
  var blob = function (i, w, s) { return '<span class="blob b-' + w + '"' + (s ? ' style="width:' + s + 'px;height:' + s + 'px"' : '') + '>' + ikon(i, s ? Math.round(s / 2) : 24) + '</span>'; };

  /* ---------- Foto dari Drive lewat /media, dengan cadangan alamat Google ---------- */
  var langsung = function (id) { return /^(data:|blob:|https?:|gambar\/|\/)/.test(id); };
  var foto = function (id, w) { return !id ? '' : langsung(id) ? id : '/media/' + encodeURIComponent(id) + '?w=' + (w || 800); };
  var video = function (id) { return !id ? '' : langsung(id) ? id : '/media/' + encodeURIComponent(id) + '?v=1'; };
  var img = function (id, w, alt, kelas) { return id ? '<img class="' + (kelas || '') + '" src="' + esc(foto(id, w)) + '" data-f="' + esc(id) + '" data-w="' + (w || 800) + '" alt="' + esc(alt || '') + '" loading="lazy" decoding="async">' : '<span class="kosong-foto ' + (kelas || '') + '" role="img" aria-label="Belum ada foto">' + ikon('katalog', 34) + '</span>'; };
  document.addEventListener('error', function (e) {
    var t = e.target; if (!t || !t.getAttribute) return;
    var n = +(t.getAttribute('data-coba') || 0);
    if (t.tagName === 'IMG' && t.getAttribute('data-f') && !langsung(t.getAttribute('data-f'))) {
      var id = encodeURIComponent(t.getAttribute('data-f')), w = t.getAttribute('data-w');
      var alt = ['https://lh3.googleusercontent.com/d/' + id + '=w' + w, 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + w][n];
      if (alt) { t.setAttribute('data-coba', n + 1); t.src = alt; }
    } else if (t.tagName === 'VIDEO' && t.getAttribute('data-f') && !langsung(t.getAttribute('data-f')) && n < 1) { t.setAttribute('data-coba', 1); t.src = 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(t.getAttribute('data-f')); }
  }, true);

  /* ---------- Pesan singkat dan lembar dialog ---------- */
  var tt, toast = function (s, jenis) { var t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } var d = $$('dialog[open]').pop(); (d || document.body).appendChild(t); t.textContent = s; t.className = 'tampil ' + (jenis || ''); clearTimeout(tt); tt = setTimeout(function () { t.className = ''; }, jenis === 'salah' ? 5000 : 2600); };
  var Lembar = {
    buka: function (o) {
      var d = document.createElement('dialog'); d.className = 'lembar ' + (o.kelas || '');
      d.innerHTML = '<div class="l-kepala"><h2>' + esc(o.judul) + '</h2><button type="button" class="bulat" data-tutup aria-label="Tutup">' + ikon('tutup') + '</button></div><div class="l-isi">' + o.isi + '</div>' + (o.kaki ? '<div class="l-kaki">' + o.kaki + '</div>' : '');
      document.body.appendChild(d);
      d.addEventListener('click', function (e) { if (e.target === d || (e.target.closest && e.target.closest('[data-tutup]'))) d.close(); });
      d.addEventListener('close', function () { var t = $('#toast', d); if (t) document.body.appendChild(t); d.remove(); if (!$('dialog[open]')) document.documentElement.classList.remove('kunci'); if (o.tutup) o.tutup(); });
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      document.documentElement.classList.add('kunci');
      if (o.siap) o.siap(d);
      return d;
    },
    tanya: function (judul, pesan, ya, bahaya) {
      return new Promise(function (ok) { var hasil = false; var d = Lembar.buka({ judul: judul, kelas: 'kecil', isi: '<p>' + esc(pesan) + '</p>', kaki: '<button type="button" class="tombol lembut" data-tutup>Kembali</button><button type="button" class="tombol ' + (bahaya ? 'bahaya' : '') + '" id="ya">' + esc(ya) + '</button>', tutup: function () { ok(hasil); } }); $('#ya', d).onclick = function () { hasil = true; d.close(); }; });
    }
  };
  /* Tombol tampak bekerja selama janji berjalan; kegagalan ditampilkan sebagai pesan. */
  var kerja = function (btn, janji, teks) {
    var isi = btn && btn.innerHTML; if (btn) { btn.disabled = true; btn.classList.add('kerja'); if (teks) btn.textContent = teks; }
    var pulih = function () { if (btn) { btn.disabled = false; btn.classList.remove('kerja'); btn.innerHTML = isi; } };
    return janji.then(function (x) { pulih(); return x; }, function (e) { pulih(); toast(e.message || 'Terjadi kesalahan.', 'salah'); throw e; });
  };
  var formObj = function (f) { var o = {}; $$('[name]', f).forEach(function (x) { if (x.type === 'radio') { if (x.checked) o[x.name] = x.value; } else o[x.name] = x.type === 'checkbox' ? x.checked : x.hasAttribute('data-angka') ? angka(x.value) : x.value; }); return o; };
  var angka = function (s) { return +String(s).replace(/[^\d]/g, '') || 0; };
  document.addEventListener('input', function (e) { var x = e.target; if (x.hasAttribute && x.hasAttribute('data-angka')) { var p = x.value.length - x.selectionEnd, v = x.value.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); x.value = v; try { x.setSelectionRange(v.length - p, v.length - p); } catch (er) { } } });
  var medan = function (label, isi, ket) { return '<label class="medan"><span>' + label + '</span>' + isi + (ket ? '<small>' + ket + '</small>' : '') + '</label>'; };
  var pilih = function (nama, daftar, v, lain) { return '<select name="' + nama + '" ' + (lain || '') + '>' + daftar.map(function (x) { var k = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(k) + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>'; };
  var ribu = function (n) { return n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; };
  var salin = function (s, pesan) {
    var cad = function () { Lembar.buka({ judul: 'Salin teks', isi: '<p>Teks sudah terpilih. Tekan Ctrl+C, atau tahan lalu pilih Salin.</p><textarea rows="8" readonly>' + esc(s) + '</textarea>', siap: function (d) { $('textarea', d).select(); } }); };
    try { navigator.clipboard.writeText(s).then(function () { toast(pesan || 'Tersalin'); }, cad); } catch (e) { cad(); }
  };

  /* ---------- Server ---------- */
  var BACA = {}; 'auth.boot dash.data produk.list stok.riwayat jual.list keu.data ai.data tim.list log.list atur.data toko.katalog tagihan.data tagihan.lihatBukti tagihan.publik kwitansi.cek notif.list kontak.data kontak.riwayat blast.data promo.data promo.stat'.split(' ').forEach(function (a) { BACA[a] = 1; });
  var NETRAL = { 'notif.kuras': 1, 'toko.event': 1 };       // tidak mengubah data yang tampil
  var kuras = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).then(function (r) { if (r && r.tunda) setTimeout(kuras, 8500); }).catch(function () { }); }, 700);
  var Galat = function (code, message) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; }; Galat.prototype = Object.create(Error.prototype);
  var API = {
    token: '', sedang: 0,
    siap: function () { return !!CFG.kirim || /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(CFG.GAS_URL || ''); },
    panggil: function (action, payload, o) {
      o = o || {}; var self = this, req = { action: action, token: this.token, payload: Object.assign({}, payload) };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) this.bilah(1);
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) self.bilah(-1);
        if (res.tokenBaru) self.simpanToken(res.tokenBaru);
        if (!res.ok) { var e = res.error || {}; if (e.code === 'AUTH_REQUIRED' && self.sesiHabis) self.sesiHabis(e.message); throw new Galat(e.code, e.message); }
        if (res.nq && !NETRAL[action]) kuras();                  // pesan WhatsApp dan email dikirim setelah layar selesai
        if (!BACA[action] && action !== 'batch' && !NETRAL[action]) Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (e) { if (!o.diam) self.bilah(-1); throw e instanceof Galat ? e : new Galat('JARINGAN', 'Tidak dapat terhubung ke server.'); });
    },
    _kirim: function (req, o, coba) {
      var self = this, ulang = BACA[req.action] || req.action === 'batch';
      if (!this.siap()) return Promise.reject(new Galat('KONFIG', 'Alamat server belum diisi di js/config.js.'));
      var kirim = CFG.kirim ? CFG.kirim(req) : (function () {
        var c = window.AbortController ? new AbortController() : null, b = setTimeout(function () { if (c) c.abort(); }, o.batas || 45000);
        return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: c ? c.signal : undefined }).then(function (r) { return r.text(); }).then(function (t) { clearTimeout(b); try { return JSON.parse(t); } catch (e) { throw new Galat('JARINGAN', 'Balasan server tidak dikenali. Periksa URL /exec dan akses "Siapa saja".'); } }, function (e) { clearTimeout(b); throw e; });
      })();
      return kirim.then(function (res) { if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(800 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); }); return res; },
        function (e) { if (ulang && coba < 2 && !(e instanceof Galat)) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); }); throw e instanceof Galat ? e : new Galat('JARINGAN', e && e.name === 'AbortError' ? 'Server terlalu lama merespons. Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa internet Anda.'); });
    },
    simpanToken: function (t) { this.token = t || ''; simpan.tulis('sshub_token', t || null); },
    bilah: function (n) { this.sedang = Math.max(0, this.sedang + n); var b = $('#bilah'); if (b) b.classList.toggle('jalan', this.sedang > 0); }
  };
  var hash = function (d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; };
  /* Tampilkan data tersimpan dulu, segarkan di latar; baca bersamaan digabung satu perjalanan. */
  var Data = {
    c: {}, jalan: {}, epoch: 0, tunda: 0, antre: null, SEGAR: 30000, berubah: null,
    k: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p) { var k = this.k(a, p), e = this.c[k]; if (e && !e.tulis) { if (e.basi || Date.now() - e.t > this.SEGAR) this._ambil(a, p, k, true); return Promise.resolve(e.d); } return this._ambil(a, p, k, false); },
    _ambil: function (a, p, k, latar) {
      var self = this, ep = this.epoch; if (this.jalan[k]) return this.jalan[k];
      return (this.jalan[k] = this._gabung(a, p || {}, latar).then(function (d) {
        delete self.jalan[k]; if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hash(d); self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
        if (latar && lama && lama.h !== h && self.berubah) self.berubah(k);
        return d;
      }, function (e) { delete self.jalan[k]; if (latar) return null; throw e; }));
    },
    _gabung: function (a, p, diam) { var self = this; return new Promise(function (ok, no) { if (!self.antre) { self.antre = []; setTimeout(function () { self._kirim(); }, 0); } self.antre.push({ a: a, p: p, ok: ok, no: no, diam: diam }); }); },
    _kirim: function () { var q = this.antre; this.antre = null; while (q && q.length) this._paket(q.splice(0, 10)); },
    _paket: function (q) {
      if (q.length === 1) { API.panggil(q[0].a, q[0].p, { diam: q[0].diam }).then(q[0].ok, q[0].no); return; }
      API.panggil('batch', { calls: q.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: q.every(function (j) { return j.diam; }) }).then(function (h) {
        q.forEach(function (j, i) { var r = h[i] || {}; if (r.tokenBaru) API.simpanToken(r.tokenBaru); if (r.ok) j.ok(r.data); else { var e = r.error || {}; if (e.code === 'AUTH_REQUIRED' && API.sesiHabis) API.sesiHabis(e.message); j.no(new Galat(e.code, e.message)); } });
      }, function (e) { q.forEach(function (j) { j.no(e); }); });
    },
    setelahTulis: function (minta, hasil) { var c = this.c, self = this; this.epoch++; if (this.tunda > 1) return;       // masih ada perubahan lain yang dikirim
       Object.keys(c).forEach(function (k) { c[k].tulis = true; }); (hasil || []).forEach(function (r, i) { if (r && r.ok && minta && minta[i]) self.c[self.k(minta[i][0], minta[i][1])] = { d: r.data, t: Date.now(), h: hash(r.data) }; }); if (this.usai) this.usai(); },
    kosongkan: function () { this.c = {}; this.jalan = {}; this.epoch++; try { sessionStorage.removeItem('sshub_swr'); } catch (e) { } },
    siapkan: function (daftar) { var self = this; daftar.forEach(function (x) { var k = self.k(x[0], x[1]); if ((!self.c[k] || self.c[k].tulis) && !self.jalan[k]) self._ambil(x[0], x[1], k, true); }); },
    /* Untuk perubahan yang langsung terlihat: ubah salinan di layar, dan kembalikan bila server menolak */
    ubah: function (a, p, fn) { var k = this.k(a, p), e = this.c[k]; if (!e) return function () { }; this.epoch++; var lama = e, d = JSON.parse(JSON.stringify(e.d)); fn(d); this.c[k] = { d: d, t: Date.now(), h: 0 }; var S = this; return function () { S.c[k] = lama; }; },
    simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 18).forEach(function (k) { if (!Data.c[k].tulis && k.indexOf('tagihan.lihatBukti') < 0) o[k] = Data.c[k]; }); sessionStorage.setItem('sshub_swr', JSON.stringify(o)); } catch (e) { } }, 1000),
    pulihkan: function () { try { var o = JSON.parse(sessionStorage.getItem('sshub_swr') || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };

  /* Pustaka yang jarang dipakai baru dimuat saat diperlukan */
  var skrip = function (src, g) { return window[g] ? Promise.resolve() : new Promise(function (ok, no) { var t = document.createElement('script'); t.src = '/' + src; t.onload = ok; t.onerror = function () { no(new Error('Berkas pendukung tidak bisa dimuat. Periksa internet Anda.')); }; document.head.appendChild(t); }); };
  var cetak = function (k, asal) { return Promise.all([skrip('js/qr.js', 'qrcode'), skrip('js/ekspor.js', 'Ekspor')]).then(function () { Ekspor.unduh(Ekspor.kwitansi(k, asal + '/kwitansi/' + k.cek), k.no + '.pdf'); }); };
  /* Pilihan aktif di baris yang bisa digeser selalu terlihat */
  var tengah = function (r) { $$('.chips.geser', r).forEach(function (c) { var a = $('[aria-pressed=true]', c); if (a && c.scrollWidth > c.clientWidth) c.scrollLeft = a.offsetLeft - c.offsetLeft - (c.clientWidth - a.offsetWidth) / 2; }); };
  window.U = { hp: function (n) { return String(n || '').replace(/^62/, '0'); }, tengah: tengah, skrip: skrip, cetak: cetak, $: $, $$: $$, esc: esc, rp: rp, ringkas: ringkas, tgl: tgl, hari: hari, geser: geser, rid: rid, jeda: jeda, debounce: debounce, simpan: simpan, ikon: ikon, putar: putar, logo: logo, blob: blob, foto: foto, video: video, img: img, toast: toast, Lembar: Lembar, kerja: kerja, formObj: formObj, angka: angka, medan: medan, pilih: pilih, ribu: ribu, salin: salin, BLN: BLN };
  window.API = API; window.Data = Data;
})();
