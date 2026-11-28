'use strict';
const UNIT = ['PC', 'Printer', 'Jaringan', 'CCTV'];
const KELENGKAPAN = ['Tas', 'Charger/Adaptor', 'Kabel Power', 'Tinta'];
const MAKS = 10, KUNCI = 'ilhami-nota';
const form = document.getElementById('form');
const daftar = document.getElementById('daftar');
const $ = id => document.getElementById(id);

const angka = t => Number(String(t).replace(/\D/g, '')) || 0;
const ribuan = n => n.toLocaleString('id-ID');
const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch { return {}; } };
const tulis = d => { try { localStorage.setItem(KUNCI, JSON.stringify(d)); } catch {} };
const dua = n => String(n).padStart(2, '0');

function hariIni() {
  const d = new Date();
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}
const nomorNota = urut => `IK-${hariIni().replace(/-/g, '').slice(2)}-${String(urut).padStart(3, '0')}`;

function buatCek(wadah, nama, pilihan) {
  pilihan.forEach(p => {
    const l = document.createElement('label');
    const c = Object.assign(document.createElement('input'), { type: 'checkbox', name: nama, value: p });
    l.append(c, p);
    $(wadah).append(l);
  });
}

function tambahBarang(b = {}) {
  if (daftar.children.length >= MAKS) return;
  const div = document.createElement('div');
  div.className = 'barang';
  div.innerHTML = `
    <select data-f="jenis" aria-label="Jenis"><option>Barang</option><option>Jasa</option></select>
    <input data-f="nama" maxlength="50" aria-label="Nama barang atau jasa">
    <input data-f="qty" inputmode="numeric" maxlength="3" aria-label="Qty">
    <input data-f="harga" inputmode="numeric" class="uang" maxlength="13" aria-label="Harga satuan">
    <button type="button" class="tombol hapus" aria-label="Hapus baris">&times;</button>`;
  div.querySelector('[data-f=jenis]').value = b.jenis || 'Barang';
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
  s.textContent = `[${terpilih.includes(p) ? '✓' : '  '}] ${p}`;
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

  // Baris rincian: baris kosong dilewati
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
    tanda.textContent = `[${b.jenis}]`;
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
  const c = s => d.status === s ? '✓' : '  ';
  isi('status', `[${c('lunas')}] LUNAS  [${c('dp')}] DP`);

  $('labelSisa').textContent = dp ? (d.status === 'lunas' ? 'Dibayar saat pelunasan' : 'Sisa yang harus dibayar') : 'Total';
  $('nilaiSisa').textContent = `Rp ${ribuan(sisa)}`;
  $('ringkasSub').textContent = `Rp ${ribuan(sub)}`;
  $('ringkasDiskon').textContent = `Rp ${ribuan(diskon)}`;
  $('ringkasDp').textContent = `Rp ${ribuan(dp)}`;
  $('totalBar').textContent = `Rp ${ribuan(sisa)}`;
  $('labelBar').textContent = dp ? (d.status === 'lunas' ? 'Pelunasan' : 'Sisa bayar') : 'Total';
  $('peringatan').textContent = sub && diskon + dp > sub ? 'Diskon + DP lebih besar dari Sub Total. Periksa lagi angkanya.' : '';

  // Ukuran halaman cetak
  document.body.classList.toggle('a4', d.kertas === 'a4');
  $('halaman').textContent = `@page { size: ${d.kertas === 'a4' ? 'A4 portrait' : '210mm 148mm'}; margin: 0; }`;
  document.title = `Nota ${d.nomor} ${d.nama}`.trim();

  tulis({ ...baca(), draf: d });
  skala();
}

function muat(d) {
  form.reset();
  Object.entries(d).forEach(([k, v]) => {
    if (typeof v === 'string' && form.elements[k]) form.elements[k].value = v;
  });
  ['unit', 'kelengkapan'].forEach(k => form.querySelectorAll(`[name=${k}]`).forEach(c => c.checked = (d[k] || []).includes(c.value)));
  daftar.replaceChildren();
  (d.barang?.length ? d.barang : [{}]).forEach(tambahBarang);
  perbarui();
}

// Perkecil pratinjau agar pas di layar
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

buatCek('cekUnit', 'unit', UNIT);
buatCek('cekKelengkapan', 'kelengkapan', KELENGKAPAN);

form.addEventListener('input', e => {
  const t = e.target;
  if (t.classList.contains('uang')) t.value = angka(t.value) ? ribuan(angka(t.value)) : '';
  if (t.dataset.f === 'qty' || t.name === 'garansi') t.value = t.value.replace(/\D/g, '');
  if (t.name === 'dp') {
    const s = form.elements.status;
    if (angka(t.value) && s.value === '') s.value = 'dp';
    if (!angka(t.value) && s.value === 'dp') s.value = '';
  }
  perbarui();
});
form.addEventListener('change', perbarui);
form.addEventListener('submit', e => e.preventDefault());

$('tambah').onclick = () => { tambahBarang(); perbarui(); daftar.lastElementChild.querySelector('input').focus(); };
$('tabIsi').onclick = () => tab(false);
$('tabLihat').onclick = () => tab(true);
$('cetak').onclick = () => window.print();
$('baru').onclick = () => {
  $('dialog').returnValue = '';
  $('dialog').showModal();
};
let jeda;
$('dialog').addEventListener('close', () => {
  if ($('dialog').returnValue !== 'ya') return;
  const simpan = baca(), lama = ambilData();
  const urut = (simpan.urut || 1) + 1;
  const nomor = nomorNota(urut);
  tulis({ urut });
  muat({ nomor, tanggal: hariIni(), teknisi: lama.teknisi, penjual: lama.penjual, garansi: lama.garansi, kertas: lama.kertas });
  tab(false);
  $('kabar').textContent = `Nota baru ${nomor} siap diisi`;
  clearTimeout(jeda);
  jeda = setTimeout(() => $('kabar').textContent = '', 2500);
});
addEventListener('resize', skala);

const awal = baca();
muat(awal.draf || { nomor: nomorNota(awal.urut || 1), tanggal: hariIni(), kertas: 'a5' });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});