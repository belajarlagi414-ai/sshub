/* SSHub — ekspor.js: membuat berkas Excel (.xlsx) dan PDF langsung di browser, serta membaca CSV. */
(function () {
  'use strict';
  var enc = function (s) { return new TextEncoder().encode(s); };
  var X = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var TAB = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  var crc = function (b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(berkas) {
    var isi = [], pusat = [], pos = 0, u2 = function (n) { return [n & 255, n >> 8 & 255]; }, u4 = function (n) { return [n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255]; };
    berkas.forEach(function (f) {
      var nm = enc(f[0]), d = enc(f[1]), c = crc(d), k = [].concat(u2(20), u2(0x800), u2(0), u2(0), u2(0x5A21), u4(c), u4(d.length), u4(d.length), u2(nm.length), u2(0));
      var lokal = new Uint8Array([0x50, 0x4B, 3, 4].concat(k)); isi.push(lokal, nm, d);
      pusat.push(new Uint8Array([0x50, 0x4B, 1, 2].concat(u2(20), k, u2(0), u2(0), u2(0), u4(0), u4(pos))), nm); pos += lokal.length + nm.length + d.length;
    });
    var uk = pusat.reduce(function (a, b) { return a + b.length; }, 0);
    return new Blob(isi.concat(pusat, [new Uint8Array([0x50, 0x4B, 5, 6, 0, 0, 0, 0].concat(u2(berkas.length), u2(berkas.length), u4(uk), u4(pos), u2(0)))]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  var kol = function (n) { var s = ''; n++; while (n) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
  /* lembar: [{nama, kepala:[...], baris:[[...]], total:[...]?}] — angka tetap angka agar bisa dijumlahkan */
  function xlsx(lembar) {
    var H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', NS = 'http://schemas.openxmlformats.org/', f = [];
    f.push(['[Content_Types].xml', H + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + lembar.map(function (l, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>']);
    f.push(['_rels/.rels', H + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + NS + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>']);
    f.push(['xl/workbook.xml', H + '<workbook xmlns="' + NS + 'spreadsheetml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><sheets>' + lembar.map(function (l, i) { return '<sheet name="' + X(l.nama.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>']);
    f.push(['xl/_rels/workbook.xml.rels', H + '<Relationships xmlns="' + NS + 'package/2006/relationships">' + lembar.map(function (l, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (lembar.length + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>']);
    f.push(['xl/styles.xml', H + '<styleSheet xmlns="' + NS + 'spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE8DB"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf fontId="0"/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="3" fontId="0" applyNumberFormat="1"/><xf numFmtId="3" fontId="1" applyFont="1" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']);
    lembar.forEach(function (l, i) {
      var semua = [l.kepala].concat(l.baris, l.total ? [l.total] : []), lebar = l.kepala.map(function (_, j) { return Math.min(46, Math.max.apply(null, semua.slice(0, 300).map(function (r) { return String(r[j] === undefined || r[j] === null ? '' : r[j]).length; })) + 4); });
      f.push(['xl/worksheets/sheet' + (i + 1) + '.xml', H + '<worksheet xmlns="' + NS + 'spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + lebar.map(function (w, j) { return '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + semua.map(function (r, y) {
        var tot = l.total && y === semua.length - 1;
        return '<row r="' + (y + 1) + '">' + r.map(function (v, x) { var a = kol(x) + (y + 1); return typeof v === 'number' && isFinite(v) ? '<c r="' + a + '" s="' + (tot ? 3 : 2) + '"><v>' + v + '</v></c>' : '<c r="' + a + '" t="inlineStr" s="' + (y === 0 ? 1 : tot ? 3 : 0) + '"><is><t xml:space="preserve">' + X(v) + '</t></is></c>'; }).join('') + '</row>';
      }).join('') + '</sheetData></worksheet>']);
    });
    return zip(f);
  }

  /* PDF A4 sederhana: judul, kartu angka, dan tabel yang otomatis pindah halaman */
  var LEB = (function () { var s = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number); return function (t, z) { var w = 0; for (var i = 0; i < t.length; i++) w += s[t.charCodeAt(i) - 32] || 556; return w * z / 1000; }; })();
  var LEBT = (function () { var s = '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584'.split(' ').map(Number); return function (t, z) { var w = 0; for (var i = 0; i < t.length; i++) w += s[t.charCodeAt(i) - 32] || 556; return w * z / 1000; }; })();
  var bersih = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[–—]/g, '-').replace(/→/g, '->').replace(/[·•]/g, '-').replace(/[^\x20-\xff]/g, '?'); };
  var kode = function (s) { return bersih(s).replace(/[\\()]/g, '\\$&'); };
  var tulis = function (c, s, x, yy, z, tebal, warna, kanan) { s = bersih(s); if (kanan) x -= (tebal ? LEBT : LEB)(s, z); c.push('BT /' + (tebal ? 'F2' : 'F1') + ' ' + z + ' Tf ' + (warna || '0.09 0.14 0.11') + ' rg ' + x.toFixed(1) + ' ' + yy.toFixed(1) + ' Td (' + kode(s) + ') Tj ET'); };
  var potong = function (s, w, z) { s = bersih(s); if (LEB(s, z) <= w) return s; while (s.length > 1 && LEB(s + '...', z) > w) s = s.slice(0, -1); return s + '...'; };
  var bungkus = function (s, w, z) { var h = [], b = ''; bersih(s).split(/\s+/).forEach(function (k) { if (b && LEB(b + ' ' + k, z) > w) { h.push(b); b = k; } else b = b ? b + ' ' + k : k; }); if (b) h.push(b); return h; };
  function rangkai(hal) {
    var ob = [], out = '%PDF-1.4\n', pos = [];
    ob.push('<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[' + hal.map(function (_, i) { return (5 + i * 2) + ' 0 R'; }).join(' ') + ']/Count ' + hal.length + '>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
    hal.forEach(function (h, i) { var s = h.join('\n'); ob.push('<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ' + (6 + i * 2) + ' 0 R>>', '<</Length ' + s.length + '>>stream\n' + s + '\nendstream'); });
    ob.forEach(function (b, i) { pos.push(out.length); out += (i + 1) + ' 0 obj\n' + b + '\nendobj\n'; });
    var xr = out.length; out += 'xref\n0 ' + (ob.length + 1) + '\n0000000000 65535 f \n' + pos.map(function (p) { return ('0000000000' + p).slice(-10) + ' 00000 n \n'; }).join('') + 'trailer<</Size ' + (ob.length + 1) + '/Root 1 0 R>>\nstartxref\n' + xr + '\n%%EOF';
    var b = new Uint8Array(out.length); for (var i = 0; i < out.length; i++) b[i] = out.charCodeAt(i) & 255;
    return new Blob([b], { type: 'application/pdf' });
  }
  function pdf(o) {
    var hal = [], c, y, L = 40, R = 555, B = 48;
    var baru = function () { c = []; hal.push(c); y = 800; }, teks = function (s, x, yy, z, tebal, warna, kanan) { tulis(c, s, x, yy, z, tebal, warna, kanan); };
    baru(); teks(o.judul, L, y, 20, true); y -= 20; teks(o.ket, L, y, 10.5, false, '0.33 0.38 0.35'); y -= 26;
    if (o.kartu) { var w = (R - L - 10 * (o.kartu.length - 1)) / o.kartu.length; o.kartu.forEach(function (k, i) { var x = L + i * (w + 10); c.push('0.93 0.957 0.93 rg ' + x.toFixed(1) + ' ' + (y - 44) + ' ' + w.toFixed(1) + ' 52 re f'); teks(k[0], x + 10, y - 10, 9, false, '0.33 0.38 0.35'); teks(k[1], x + 10, y - 30, 13, true); }); y -= 74; }
    (o.tabel || []).forEach(function (t) {
      if (y < 140) baru();
      teks(t.judul, L, y, 13, true); y -= 20;
      var W = t.lebar, tot = W.reduce(function (a, b) { return a + b; }, 0), xs = [], x = L; W.forEach(function (v) { xs.push(x); x += v / tot * (R - L); }); xs.push(R);
      var garis = function (r, tebal, latar) { if (latar) c.push('0.863 0.91 0.859 rg ' + L + ' ' + (y - 5) + ' ' + (R - L) + ' 17 re f'); r.forEach(function (v, i) { var a = typeof v === 'number', kn = t.angka && t.angka.indexOf(i) >= 0, s = a ? U.rp(v).replace('Rp', i === t.jumlah ? '' : 'Rp') : v; s = potong(s, xs[i + 1] - xs[i] - 8, 9); teks(s, kn ? xs[i + 1] - 4 : xs[i] + 4, y, 9, tebal, null, kn); }); y -= 17; };
      garis(t.kepala, true, true);
      if (!t.baris.length) { teks('Tidak ada data.', L + 4, y, 9, false, '0.33 0.38 0.35'); y -= 17; }
      t.baris.forEach(function (r) { if (y < B + 12) { baru(); garis(t.kepala, true, true); } garis(r); c.push('0.9 0.915 0.895 RG 0.5 w ' + L + ' ' + (y + 12) + ' m ' + R + ' ' + (y + 12) + ' l S'); });
      if (t.total) garis(t.total, true); y -= 18;
    });
    hal.forEach(function (h, i) { c = h; teks('Halaman ' + (i + 1) + ' dari ' + hal.length, R, 28, 8.5, false, '0.33 0.38 0.35', true); });
    return rangkai(hal);
  }

  /* Kwitansi A4: rincian, terbilang, dan kode QR untuk mengecek keasliannya */
  var ANGKA = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function terbilang(n) { n = Math.floor(n); var f = function (x) { return x < 12 ? ANGKA[x] : x < 20 ? ANGKA[x - 10] + ' belas' : x < 100 ? ANGKA[Math.floor(x / 10)] + ' puluh ' + f(x % 10) : x < 200 ? 'seratus ' + f(x - 100) : x < 1000 ? ANGKA[Math.floor(x / 100)] + ' ratus ' + f(x % 100) : x < 2000 ? 'seribu ' + f(x - 1000) : x < 1e6 ? f(Math.floor(x / 1000)) + ' ribu ' + f(x % 1000) : x < 1e9 ? f(Math.floor(x / 1e6)) + ' juta ' + f(x % 1e6) : f(Math.floor(x / 1e9)) + ' miliar ' + f(x % 1e9); }; return (n ? f(n) : 'nol').replace(/\s+/g, ' ').trim() + ' rupiah'; }
  function kwitansi(k, tautan) {
    var hal = [], c, y, L = 48, R = 547, RD = '0.25 0.29 0.26', HJ = '0.184 0.42 0.29', baru = function () { c = []; hal.push(c); y = 790; }, teks = function (s, x, yy, z, t, w, kn) { tulis(c, s, x, yy, z, t, w, kn); }, garis = function (yy) { c.push('0.87 0.92 0.88 RG 0.8 w ' + L + ' ' + yy.toFixed(1) + ' m ' + R + ' ' + yy.toFixed(1) + ' l S'); };
    baru(); c.push(HJ + ' rg 0 826 595 16 re f'); teks(k.toko.nama, L, y, 19, true); teks('KWITANSI', R, y, 19, true, HJ, true); y -= 17;
    bungkus([k.toko.alamat, k.toko.no_wa && 'WhatsApp ' + U.hp(k.toko.no_wa)].filter(Boolean).join(' - '), 300, 9.5).slice(0, 3).forEach(function (s) { teks(s, L, y, 9.5, false, RD); y -= 13; }); teks(k.no, R, 773, 11, true, null, true); teks(U.tgl(k.tanggal), R, 759, 9.5, false, RD, true); y = Math.min(y, 752) - 10; garis(y); y -= 24;
    [['Diterima dari', k.nama || 'Pelanggan'], ['Dibayar dengan', k.metode], ['Untuk', 'Pesanan ' + k.isi.map(function (i) { return i.no; }).join(', ')]].forEach(function (b) { teks(b[0], L, y, 10, false, RD); bungkus(b[1], 370, 10.5).forEach(function (s, i) { if (i) y -= 14; teks(s, L + 110, y, 10.5, true); }); y -= 19; }); y -= 6;
    var kepala = function () { c.push('0.91 0.965 0.925 rg ' + L + ' ' + (y - 6) + ' ' + (R - L) + ' 20 re f'); teks('Barang', L + 8, y, 9.5, true); teks('Jumlah', 372, y, 9.5, true, null, true); teks('Harga', 456, y, 9.5, true, null, true); teks('Subtotal', R - 8, y, 9.5, true, null, true); y -= 22; }; kepala();
    var jaga = function (n) { if (y < n) { baru(); kepala(); } };
    k.isi.forEach(function (p) {
      if (k.isi.length > 1) { jaga(90); teks(p.no, L + 8, y, 9.5, true, HJ); y -= 16; }
      p.items.forEach(function (i) { jaga(90); teks(potong(i.nama, 270, 10), L + 8, y, 10); teks(String(i.qty), 372, y, 10, false, null, true); teks(U.rp(i.harga), 456, y, 10, false, null, true); teks(U.rp(i.qty * i.harga - (i.diskon || 0)), R - 8, y, 10, false, null, true); y -= 8; garis(y); y -= 14; });
      [['Diskon', p.diskon, '-'], ['Ongkir', p.ongkir, '']].forEach(function (x) { if (x[1]) { jaga(90); teks(x[0], 456, y, 10, false, RD, true); teks(x[2] + U.rp(x[1]), R - 8, y, 10, false, null, true); y -= 16; } });
    });
    jaga(230); y -= 12; c.push('0.91 0.965 0.925 rg ' + L + ' ' + (y - 24) + ' ' + (R - L) + ' 38 re f'); teks('Total diterima', L + 12, y - 9, 12, true); teks(U.rp(k.jumlah), R - 12, y - 10, 16, true, HJ, true); y -= 44;
    var t = terbilang(k.jumlah); bungkus('Terbilang: ' + t, R - L, 10).forEach(function (s) { teks(s, L, y, 10, false, RD); y -= 14; }); y -= 12;
    var q = qrcode(0, 'M'); q.addData(tautan); q.make(); var n = q.getModuleCount(), sz = 104, u = sz / n, yq = y - sz; c.push('0.07 0.12 0.09 rg'); for (var r = 0; r < n; r++) for (var m = 0; m < n; m++) if (q.isDark(r, m)) c.push((L + m * u).toFixed(2) + ' ' + (yq + sz - (r + 1) * u).toFixed(2) + ' ' + (u + .05).toFixed(2) + ' ' + (u + .05).toFixed(2) + ' re f');
    teks('Pindai untuk mengecek keaslian kwitansi ini.', L + sz + 16, y - 14, 9.5, false, RD); teks('Diterima oleh', R, y - 14, 9.5, false, RD, true); teks(k.penerima || k.toko.nama, R, yq + 14, 11, true, null, true); teks(k.toko.nama, R, yq, 9.5, false, RD, true);
    return rangkai(hal);
  }

  /* CSV: pemisah koma, titik koma, atau tab; tanda kutip ganda didukung */
  function csv(t) {
    t = t.replace(/^\ufeff/, ''); var b1 = t.split(/\r?\n/)[0], n = function (c) { return b1.split(c).length; }, p = n('\t') > n(';') && n('\t') > n(',') ? '\t' : n(';') > n(',') ? ';' : ',';
    var r = [], s = [], v = '', kutip = false;
    for (var i = 0; i < t.length; i++) { var c = t[i]; if (kutip) { if (c === '"') { if (t[i + 1] === '"') { v += '"'; i++; } else kutip = false; } else v += c; } else if (c === '"') kutip = true; else if (c === p) { s.push(v); v = ''; } else if (c === '\n') { s.push(v.replace(/\r$/, '')); r.push(s); s = []; v = ''; } else v += c; }
    if (v || s.length) { s.push(v.replace(/\r$/, '')); r.push(s); }
    return r.filter(function (x) { return x.some(function (y) { return y.trim(); }); });
  }
  function unduh(blob, nama) { if (window.SSHUB.unduh) return window.SSHUB.unduh(blob, nama); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }
  window.Ekspor = { terbilang: terbilang, kwitansi: kwitansi, xlsx: xlsx, pdf: pdf, csv: csv, unduh: unduh };
})();
