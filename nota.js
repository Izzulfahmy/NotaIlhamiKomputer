'use strict';
const UNIT = ['PC', 'Printer', 'Jaringan', 'CCTV'];
const KELENGKAPAN = ['Tas', 'Charger/Adaptor', 'Kabel Power', 'Tinta'];
const MAKS = 10, KUNCI = 'ilhami-nota', KUNCI_RIWAYAT = 'ilhami-riwayat';
const DEFAULT_NAMA = 'Izzul Fahmi';
const form = document.getElementById('form');
const daftar = document.getElementById('daftar');
const $ = id => document.getElementById(id);

const angka = t => Number(String(t).replace(/\D/g, '')) || 0;
const ribuan = n => n.toLocaleString('id-ID');
const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch { return {}; } };
const tulis = d => { try { localStorage.setItem(KUNCI, JSON.stringify(d)); } catch {} };
const bacaRiwayat = () => { try { return JSON.parse(localStorage.getItem(KUNCI_RIWAYAT)) || []; } catch { return []; } };
const tulisRiwayat = r => { try { localStorage.setItem(KUNCI_RIWAYAT, JSON.stringify(r)); } catch {} };
const dua = n => String(n).padStart(2, '0');

function hariIni() {
  const d = new Date();
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}
const nomorNota = urut => `IK-${hariIni().replace(/-/g, '').slice(2)}-${String(urut).padStart(3, '0')}`;

function infoKabar(teks) {
  $('kabar').textContent = teks;
  clearTimeout(window._jedaKabar);
  if (teks) window._jedaKabar = setTimeout(() => $('kabar').textContent = '', 2800);
}

// Simpan nota saat ini ke database lokal (ilhami-riwayat)
function simpanKeRiwayat(tampilkanNotif = false) {
  const d = ambilData();
  const barangValid = d.barang.filter(b => b.nama.trim() || angka(b.harga));
  if (!d.nama.trim() && !barangValid.length) {
    if (tampilkanNotif) infoKabar('Isi nama pelanggan atau minimal 1 barang/jasa dulu.');
    return false;
  }

  let sub = 0;
  barangValid.forEach(b => { sub += angka(b.qty) * angka(b.harga); });
  const diskon = angka(d.diskon);
  const dp = angka(d.dp);
  const totalNet = Math.max(0, sub - diskon);
  const sisa = Math.max(0, totalNet - dp);

  const rekaman = {
    ...d,
    ringkasan: { sub, diskon, dp, totalNet, sisa },
    disimpanPada: new Date().toISOString()
  };

  const riwayat = bacaRiwayat();
  const idx = riwayat.findIndex(item => item.nomor === d.nomor);
  if (idx >= 0) {
    riwayat[idx] = rekaman;
  } else {
    riwayat.unshift(rekaman);
  }
  tulisRiwayat(riwayat);

  if (tampilkanNotif) {
    infoKabar(`Nota ${d.nomor} tersimpan ke Riwayat`);
  }
  return true;
}

function buatCek(wadah, nama, pilihan) {
  pilihan.forEach(p => {
    const l = document.createElement('label');
    const c = Object.assign(document.createElement('input'), { type: 'checkbox', name: nama, value: p });
    l.append(c, p);
    $(wadah).append(l);
  });
}

function perbaruiWarnaJenis(sel) {
  sel.classList.toggle('tipe-b', sel.value === 'B');
  sel.classList.toggle('tipe-j', sel.value === 'J');
}

function tambahBarang(b = {}) {
  if (daftar.children.length >= MAKS) return;
  const div = document.createElement('div');
  div.className = 'barang';
  div.innerHTML = `
    <select data-f="jenis" aria-label="Jenis (B = Barang, J = Jasa)">
      <option value="B">B</option>
      <option value="J">J</option>
    </select>
    <input data-f="nama" maxlength="50" aria-label="Nama barang atau jasa">
    <input data-f="qty" inputmode="numeric" maxlength="3" aria-label="Qty">
    <input data-f="harga" inputmode="numeric" class="uang" maxlength="13" aria-label="Harga satuan">
    <button type="button" class="tombol hapus" aria-label="Hapus baris">&times;</button>`;

  const selJenis = div.querySelector('[data-f=jenis]');
  let jenisAwal = b.jenis || 'B';
  if (jenisAwal === 'Barang') jenisAwal = 'B';
  if (jenisAwal === 'Jasa') jenisAwal = 'J';
  selJenis.value = jenisAwal;
  perbaruiWarnaJenis(selJenis);

  div.querySelector('[data-f=nama]').value = b.nama || '';
  div.querySelector('[data-f=qty]').value = b.qty ?? '1';
  div.querySelector('[data-f=harga]').value = b.harga || '';
  div.querySelector('.hapus').onclick = () => {
    div.remove();
    if (!daftar.children.length) tambahBarang();
    perbarui();
  };
  daftar.append(div);
  $('tambah').disabled = daftar.children.length >= MAKS;
}

function ambilData() {
  const d = {};
  ['nomor', 'tanggal', 'teknisi', 'nama', 'alamat', 'hp', 'unitLain', 'kelengkapanLain',
   'diskon', 'dp', 'status', 'garansi', 'penjual', 'kertas'].forEach(k => d[k] = form.elements[k].value);
  ['unit', 'kelengkapan'].forEach(k => d[k] = [...form.querySelectorAll(`[name=${k}]:checked`)].map(c => c.value));
  d.barang = [...daftar.children].map(div => Object.fromEntries(
    [...div.querySelectorAll('[data-f]')].map(i => [i.dataset.f, i.value])));
  return d;
}

const isi = (k, teks) => document.querySelector(`#nota [data-k="${k}"]`).textContent = teks;
const kotak = (id, pilihan, terpilih) => $(id).replaceChildren(...pilihan.map(p => {
  const s = document.createElement('span');
  s.textContent = `[${terpilih.includes(p) ? '✓' : '  '}] ${p}`;
  return s;
}));

function perbarui() {
  const d = ambilData();
  $('tambah').disabled = daftar.children.length >= MAKS;
  ['nomor', 'teknisi', 'nama', 'alamat', 'hp', 'unitLain', 'kelengkapanLain'].forEach(k => isi(k, d[k]));
  isi('tanggal', d.tanggal.split('-').reverse().join('/'));
  isi('garansi', d.garansi || '.....');
  isi('penjual', d.penjual ? `( ${d.penjual} )` : '(.............................)');
  kotak('notaUnit', UNIT, d.unit);
  kotak('notaKelengkapan', KELENGKAPAN, d.kelengkapan);

  const barang = d.barang.filter(b => b.nama.trim() || angka(b.harga));
  let sub = 0;
  $('notaBarang').innerHTML = Array.from({ length: MAKS }, (_, i) =>
    `<tr class="item"><td><div class="sel tengah">${i + 1}</div></td><td><div class="sel tengah"></div></td><td><div class="sel"></div></td><td><div class="sel kanan"></div></td><td><div class="sel kanan"></div></td></tr>`).join('');
  barang.forEach((b, i) => {
    const sel = $('notaBarang').rows[i].querySelectorAll('.sel');
    const qty = angka(b.qty), harga = angka(b.harga), jumlah = qty * harga;
    sub += jumlah;
    sel[1].textContent = b.qty;
    const tanda = document.createElement('span');
    tanda.className = 'jenis';
    const labelJenis = (b.jenis === 'J' || b.jenis === 'Jasa') ? 'Jasa' : 'Barang';
    tanda.textContent = `[${labelJenis}]`;
    sel[2].replaceChildren(tanda, b.nama);
    sel[3].textContent = harga ? ribuan(harga) : '';
    sel[4].textContent = jumlah ? ribuan(jumlah) : '';
  });

  const diskon = angka(d.diskon), dp = angka(d.dp);
  const sisa = Math.max(0, sub - diskon - dp);
  isi('sub', sub ? `Rp ${ribuan(sub)}` : 'Rp');
  isi('diskon', diskon ? `Rp ${ribuan(diskon)}` : sub ? 'Rp -' : 'Rp');
  isi('dp', dp ? `Rp ${ribuan(dp)}` : sub ? 'Rp -' : 'Rp');
  isi('sisa', sub ? `Rp ${ribuan(sisa)}` : 'Rp');
  const c = s => d.status === s ? '✓' : '  ';
  isi('status', `[${c('lunas')}] LUNAS  [${c('dp')}] DP`);

  $('labelSisa').textContent = dp ? (d.status === 'lunas' ? 'Dibayar saat pelunasan' : 'Sisa yang harus dibayar') : 'Total';
  $('nilaiSisa').textContent = `Rp ${ribuan(sisa)}`;
  $('ringkasSub').textContent = `Rp ${ribuan(sub)}`;
  $('ringkasDiskon').textContent = `Rp ${ribuan(diskon)}`;
  $('ringkasDp').textContent = `Rp ${ribuan(dp)}`;
  $('totalBar').textContent = `Rp ${ribuan(sisa)}`;
  $('labelBar').textContent = dp ? (d.status === 'lunas' ? 'Pelunasan' : 'Sisa bayar') : 'Total';
  $('peringatan').textContent = sub && diskon + dp > sub ? 'Diskon + DP lebih besar dari Sub Total. Periksa lagi angkanya.' : '';

  document.body.classList.toggle('a4', d.kertas === 'a4');
  $('halaman').textContent = `@page { size: ${d.kertas === 'a4' ? 'A4 portrait' : '210mm 148mm'}; margin: 0; }`;
  document.title = `Nota ${d.nomor} ${d.nama}`.trim();

  tulis({ ...baca(), draf: d });
  skala();
}

function muat(d) {
  form.reset();
  form.elements.teknisi.value = DEFAULT_NAMA;
  form.elements.penjual.value = DEFAULT_NAMA;
  form.elements.status.value = 'lunas';

  Object.entries(d).forEach(([k, v]) => {
    if (typeof v === 'string' && form.elements[k]) form.elements[k].value = v;
  });
  ['unit', 'kelengkapan'].forEach(k => form.querySelectorAll(`[name=${k}]`).forEach(c => c.checked = (d[k] || []).includes(c.value)));
  daftar.replaceChildren();
  (d.barang?.length ? d.barang : [{}]).forEach(tambahBarang);
  perbarui();
}

function skala() {
  const bingkai = $('bingkai'), kertas = $('kertas');
  if (!bingkai.clientWidth) return;
  const s = Math.min(1, bingkai.clientWidth / kertas.offsetWidth);
  kertas.style.transform = `scale(${s})`;
  bingkai.style.height = `${kertas.offsetHeight * s + 12}px`;
}

function tab(lihat) {
  document.body.classList.toggle('lihat', lihat);
  $('tabLihat').classList.toggle('aktif', lihat);
  $('tabIsi').classList.toggle('aktif', !lihat);
  skala();
  scrollTo(0, 0);
}

// Download PDF presisi 100% + otomatis simpan ke riwayat
async function unduhPdf() {
  simpanKeRiwayat(false);

  if (typeof html2pdf === 'undefined') {
    infoKabar('Library PDF belum termuat. Gunakan Cetak -> Save as PDF.');
    return;
  }

  const btn = $('unduhPdf');
  const teksAsli = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Proses...';

  const d = ambilData();
  const isA4 = d.kertas === 'a4';
  const namaFile = `Nota_${d.nomor || 'Ilhami'}${d.nama ? '_' + d.nama.trim().replace(/\s+/g, '_') : ''}.pdf`;

  const overlay = document.createElement('div');
  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    background: '#fff',
    zIndex: '99999',
    overflow: 'auto',
    display: 'flex',
    justifyContent: 'flex-start',
    alignItems: 'flex-start'
  });

  const klonNota = $('nota').cloneNode(true);
  Object.assign(klonNota.style, {
    width: '210mm',
    minWidth: '210mm',
    height: '147.6mm',
    margin: '0',
    boxShadow: 'none',
    transform: 'none'
  });
  if (isA4) klonNota.style.borderBottom = '1px dashed #000';

  const svgLogo = klonNota.querySelector('svg.logo');
  if (svgLogo) {
    const svgClone = svgLogo.cloneNode(true);
    svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svgClone.setAttribute('width', '65');
    svgClone.setAttribute('height', '65');
    const svgString = new XMLSerializer().serializeToString(svgClone);
    const imgLogo = document.createElement('img');
    imgLogo.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
    imgLogo.className = 'logo';
    Object.assign(imgLogo.style, { width: '17mm', height: '17mm', flex: 'none', display: 'block' });
    svgLogo.replaceWith(imgLogo);
  }

  overlay.appendChild(klonNota);
  document.body.appendChild(overlay);

  const imgBaru = klonNota.querySelector('img.logo');
  if (imgBaru && !imgBaru.complete) {
    await new Promise(resolve => { imgBaru.onload = resolve; imgBaru.onerror = resolve; });
  }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  const lebarPx = klonNota.offsetWidth;
  const tinggiPx = klonNota.offsetHeight;

  const opsi = {
    margin: 0,
    filename: namaFile,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 3,
      useCORS: true,
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      width: lebarPx,
      height: tinggiPx,
      windowWidth: lebarPx,
      windowHeight: tinggiPx
    },
    jsPDF: {
      unit: 'mm',
      format: isA4 ? [210, 297] : [210, 148],
      orientation: isA4 ? 'portrait' : 'landscape'
    }
  };

  try {
    await html2pdf().set(opsi).from(klonNota).save();
    infoKabar(`PDF diunduh & nota disimpan: ${namaFile}`);
  } catch (err) {
    infoKabar('Gagal membuat PDF. Coba gunakan Cetak.');
  } finally {
    overlay.remove();
    btn.disabled = false;
    btn.textContent = teksAsli;
  }
}

buatCek('cekUnit', 'unit', UNIT);
buatCek('cekKelengkapan', 'kelengkapan', KELENGKAPAN);

form.addEventListener('input', e => {
  const t = e.target;
  if (t.classList.contains('uang')) t.value = angka(t.value) ? ribuan(angka(t.value)) : '';
  if (t.dataset.f === 'qty' || t.name === 'garansi') t.value = t.value.replace(/\D/g, '');
  if (t.name === 'dp') {
    const s = form.elements.status;
    if (angka(t.value) && s.value === 'lunas') s.value = 'dp';
    if (!angka(t.value) && s.value === 'dp') s.value = 'lunas';
  }
  perbarui();
});

form.addEventListener('change', e => {
  if (e.target.dataset.f === 'jenis') perbaruiWarnaJenis(e.target);
  perbarui();
});
form.addEventListener('submit', e => e.preventDefault());

$('tambah').onclick = () => { tambahBarang(); perbarui(); daftar.lastElementChild.querySelector('input').focus(); };
$('tabIsi').onclick = () => tab(false);
$('tabLihat').onclick = () => tab(true);
$('simpanRiwayat').onclick = () => simpanKeRiwayat(true);
$('cetak').onclick = () => {
  simpanKeRiwayat(false);
  window.print();
};
$('unduhPdf').onclick = unduhPdf;
$('baru').onclick = () => {
  $('dialog').returnValue = '';
  $('dialog').showModal();
};

$('dialog').addEventListener('close', () => {
  if ($('dialog').returnValue !== 'ya') return;
  const simpan = baca(), lama = ambilData();
  const urut = (simpan.urut || 1) + 1;
  const nomor = nomorNota(urut);
  tulis({ urut });
  muat({
    nomor,
    tanggal: hariIni(),
    teknisi: lama.teknisi || DEFAULT_NAMA,
    penjual: lama.penjual || DEFAULT_NAMA,
    status: 'lunas',
    garansi: lama.garansi,
    kertas: lama.kertas
  });
  tab(false);
  infoKabar(`Nota baru ${nomor} siap diisi`);
});
addEventListener('resize', skala);

// Cek apakah halaman dibuka dari riwayat (?buka=NOMOR_NOTA)
const params = new URLSearchParams(location.search);
const nomorBuka = params.get('buka');
const awal = baca();

if (nomorBuka) {
  const ditemukan = bacaRiwayat().find(item => item.nomor === nomorBuka);
  if (ditemukan) {
    muat(ditemukan);
    infoKabar(`Memuat nota ${nomorBuka}`);
    history.replaceState(null, '', 'nota.html');
  } else {
    muat(awal.draf || { nomor: nomorNota(awal.urut || 1), tanggal: hariIni(), teknisi: DEFAULT_NAMA, penjual: DEFAULT_NAMA, status: 'lunas', kertas: 'a5' });
  }
} else {
  muat(awal.draf || {
    nomor: nomorNota(awal.urut || 1),
    tanggal: hariIni(),
    teknisi: DEFAULT_NAMA,
    penjual: DEFAULT_NAMA,
    status: 'lunas',
    kertas: 'a5'
  });
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});