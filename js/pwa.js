/* SSHub — pwa.js: memasang aplikasi di HP atau laptop, dan memberi tahu bila ada versi baru. */
(function () {
  'use strict';
  var tanya = null, ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), sudah = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); tanya = e; });
  window.addEventListener('appinstalled', function () { tanya = null; sudah = true; U.toast('Aplikasi terpasang'); });
  window.Pasang = {
    bisa: function () { return !sudah && (!!tanya || ios || /android|chrome|edg/i.test(navigator.userAgent)); },
    mulai: function () {
      if (tanya) { tanya.prompt(); tanya.userChoice.then(function () { tanya = null; }); return; }
      U.Lembar.buka({ judul: 'Pasang aplikasi', kelas: 'kecil', isi: '<ol class="tumpuk rapat" style="list-style:decimal;padding-left:20px">' + (ios ? '<li>Buka halaman ini di Safari.</li><li>Ketuk tombol Bagikan di bawah layar.</li><li>Pilih Tambahkan ke Layar Utama, lalu Tambah.</li>' : '<li>Buka menu browser (titik tiga di kanan atas).</li><li>Pilih Instal aplikasi atau Tambahkan ke layar utama.</li><li>Ikon toko muncul di layar perangkat Anda.</li>') + '</ol>' });
    }
  };
  if (!('serviceWorker' in navigator) || (location.protocol !== 'https:' && location.hostname !== 'localhost')) return;
  var pernah = !!navigator.serviceWorker.controller;
  window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').then(function (r) { setInterval(function () { if (!document.hidden) r.update().catch(function () { }); }, 3600000); }).catch(function () { }); });
  /* Versi baru dipakai saat halaman dibuka lagi. Isian yang sedang diketik tidak hilang. */
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (!pernah) { pernah = true; return; } var b = document.createElement('div'); b.className = 'pasang baru-v'; b.innerHTML = '<span>Versi baru sudah siap.</span><button type="button" class="tombol kecil">Muat ulang</button>'; b.lastChild.onclick = function () { location.reload(); }; document.body.appendChild(b); });
})();
