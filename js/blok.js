/* SSHub — blok.js: menggambar halaman promo dari blok. Dipakai halaman pengunjung dan pratinjau di panel. */
(function () {
  'use strict';
  var esc = U.esc, ikon = U.ikon;
  /* c = {produk:[], testimoni:[], kartu:fn(produk), edit:nomorBlokTerpilih?} */
  function gambar(blok, c) {
    var tombol = function (b, kelas) { return b.tombol ? '<button type="button" class="tombol ' + (kelas || '') + '" data-a="tujuan" data-id="' + esc(b.tujuan || 'katalog') + '" style="justify-self:start;align-self:flex-start">' + (b.tujuan === 'wa' ? ikon('wa') : '') + esc(b.tombol) + '</button>' : ''; };
    var media = function (b, w) { return b.jenis === 'video' ? '<video src="' + esc(U.video(b.media)) + '" data-f="' + esc(b.media) + '" ' + (b.poster ? 'poster="' + esc(U.foto(b.poster, w)) + '"' : '') + ' autoplay muted loop playsinline></video>' : U.img(b.media, w, ''); };
    var isi = {
      hero: function (b) { return '<section class="lp-h" @>' + media(b, 1600) + '<div><h2>' + esc(b.judul) + '</h2>' + (b.teks ? '<p class="pra">' + esc(b.teks) + '</p>' : '') + tombol(b) + '</div></section>'; },
      cerita: function (b) { return '<section @><div class="lp-c' + (b.media ? ' dgn' : '') + '">' + (b.media ? U.img(b.media, 1000, '') : '') + '<div class="tumpuk rapat"><h2>' + esc(b.judul) + '</h2><p class="pra redup">' + esc(b.teks) + '</p></div></div></section>'; },
      produk: function (b) { var l = (b.ids || []).map(function (i) { return c.produk.filter(function (p) { return p.id === i; })[0]; }).filter(Boolean); return l.length || c.edit !== undefined ? '<section class="tumpuk" @><h2>' + esc(b.judul) + '</h2>' + (l.length ? '<div class="produk">' + l.map(c.kartu).join('') + '</div>' : '<p class="redup">Pilih produk yang ditampilkan.</p>') + '</section>' : ''; },
      testimoni: function (b) { var l = (b.ids || []).map(function (i) { return c.testimoni.filter(function (t) { return t.id === i; })[0]; }).filter(Boolean); return l.length || c.edit !== undefined ? '<section class="tumpuk" @><h2>' + esc(b.judul) + '</h2>' + (l.length ? '<div class="lp-t">' + l.map(function (t) { return '<blockquote><p class="pra">' + esc(t.isi) + '</p><b class="tebal">' + esc(t.nama) + '</b></blockquote>'; }).join('') + '</div>' : '<p class="redup">Pilih testimoni pelanggan. Bagian ini tidak tampil selama masih kosong.</p>') + '</section>' : ''; },
      mundur: function (b) { return b.sampai || c.edit !== undefined ? '<section @><h2>' + esc(b.judul) + '</h2><div class="mundur" data-sampai="' + esc(b.sampai) + '" role="timer">' + hitung(b.sampai) + '</div></section>' : ''; },
      tanya: function (b) { return '<section class="tumpuk" @><h2>' + esc(b.judul) + '</h2><div>' + (b.isi || []).map(function (q) { return '<details><summary>' + esc(q.q) + '</summary><p class="pra redup" style="padding-top:8px">' + esc(q.a) + '</p></details>'; }).join('') + '</div></section>'; },
      ajakan: function (b) { return '<section @><div class="kartu tumpuk" style="background:var(--g2);box-shadow:none"><h2>' + esc(b.judul) + '</h2>' + (b.teks ? '<p class="pra">' + esc(b.teks) + '</p>' : '') + tombol(b) + '</div></section>'; }
    };
    return '<div class="lp">' + blok.map(function (b, i) { return b.sembunyi || !isi[b.t] ? '' : isi[b.t](b).replace('@', c.edit === undefined ? '' : 'data-blok="' + i + '"' + (c.edit === i ? ' aria-current="true"' : '')); }).join('') + '</div>';
  }
  function hitung(s) {
    var t = s ? new Date(s.length === 10 ? s + 'T23:59:59' : s) - new Date() : 0; if (!s) return '<p class="redup">Isi tanggal berakhirnya.</p>'; if (t <= 0) return '<p class="redup">Promo ini sudah berakhir.</p>'; t = Math.floor(t / 1000);
    return [[Math.floor(t / 86400), 'hari'], [Math.floor(t / 3600) % 24, 'jam'], [Math.floor(t / 60) % 60, 'menit'], [t % 60, 'detik']].map(function (x) { return '<div><b>' + ('0' + x[0]).slice(-2) + '</b>' + x[1] + '</div>'; }).join('');
  }
  setInterval(function () { if (!document.hidden) U.$$('.mundur[data-sampai]').forEach(function (e) { if (e.getAttribute('data-sampai')) e.innerHTML = hitung(e.getAttribute('data-sampai')); }); }, 1000);
  window.Blok = { gambar: gambar, nama: { hero: 'Pembuka', cerita: 'Cerita', produk: 'Produk', testimoni: 'Testimoni', mundur: 'Hitung mundur', tanya: 'Tanya jawab', ajakan: 'Ajakan' }, ikon: { hero: 'kamera', cerita: 'ubah', produk: 'katalog', testimoni: 'bintang', mundur: 'jam', tanya: 'info', ajakan: 'promo' } };
})();
