import test from 'node:test';
import assert from 'node:assert/strict';
import { faktaGrafik, buatPembahasanGrafikWithMeta, verifikasiHasilAI } from '../lib/ai';
import { hitungRingkasanNilai } from '../lib/hitung';
import { hitungPolaSelisihAgregat as rekap, hitungKonfirmasiWawancaraRekap, evaluateAiDataReadiness } from '../lib/pembahasan-server';
import { buildKonfirmasiNarasi, isKonfirmasiNarasiStillFresh } from '../lib/ekspose-config';
import { versiRekap } from '../lib/rekap-aktif';
import { kegiatanDemo, ringkasDokumen } from '../lib/simulasi';

const pair = (l: number | null, m: number | null) => ({hasil:{rataSurveiL:l, rataWawancaraM:m}});
const g = {judul:'Manfaat', slide:'4', labelA:'Survei', labelB:'Wawancara',
  dataA:[0,0,1,19,10], dataB:[0,1,7,6,15], totalA:30, totalB:29};

test('Rata-rata per pasangan, kosong berbeda dengan nol', () => {
  const s = rekap([pair(100,null),pair(75,60),pair(25,0)]);
  assert.equal(s.totalBerpasangan,2);
  assert.equal(s.rataSurveiPasangan,50);
  assert.equal(s.rataWawancaraPasangan,30);
  assert.equal(s.rataSelisih,-20);
  assert.equal(rekap([pair(100,null)]).rataSelisih,null);
  assert.equal(rekap([]).rataSelisih,null);
});
test('Batas ±15 inklusif', () => {
  const s = rekap([pair(65,50),pair(50,65),pair(66,50),pair(50,66)]);
  assert.deepEqual([s.selaras,s.surveiJauhLebihTinggi,s.wawancaraJauhLebihTinggi],[2,1,1]);
});
test('Rata-rata wawancara dan nilai berbobot berbeda', () => {
  const h = hitungRingkasanNilai({s_panjang:3,s_tujuan:3,s_manfaat:3,w_menengah:30,w_panjang:30,w_tujuan:30,w_manfaat:30,w_komunikasi:80});
  assert.deepEqual([h.rataSurveiL,h.rataWawancaraM,h.totalForm],[75,30,35]);
});
test('Kelengkapan nol, di bawah ambang, tepat ambang, sebagian dan penuh', () => {
  const status = (n:number) => evaluateAiDataReadiness(rekap(Array.from({length:30},(_,i)=>pair(75,i<n?60:null)))).status;
  assert.deepEqual([0,23,24,29,30].map(status),['blocked','blocked','warning','warning','ready']);
});
test('Menolak seri yang tertukar dan kesalahan pada rentang rendah', () => {
  const f = faktaGrafik(g);
  const teks = ['Konsentrasi penilaian bervariasi.',f.poin2,f.poin3,f.poin4].join('\n');
  assert.ok(verifikasiHasilAI(teks,g));
  assert.ok(!verifikasiHasilAI(teks.replace('survei 10 peserta, wawancara 15','survei 15 peserta, wawancara 10'),g));
  assert.ok(!verifikasiHasilAI(teks.replace('7 peserta','8 peserta'),g));
  assert.match(f.poin4,/1–25/);
  assert.match(faktaGrafik({...g,labelA:'Jangka Menengah'}).poin2,/jangka menengah 10 peserta, jangka panjang 15/);
});
test('Konfirmasi mengikuti label dan perubahan hanya memengaruhi slide terkait', () => {
  const hasil = (statusKonfirmasi:string) => hitungKonfirmasiWawancaraRekap([
    {wawancara:[{kriteria:'manfaat',statusKonfirmasi}]},{wawancara:[]}]);
  const a = hasil('YA'), b = hasil('TIDAK');
  assert.equal(a.manfaat.belumKonfirmasi,1);
  const teks = buildKonfirmasiNarasi(a,'grafik4').join(' ');
  assert.ok(isKonfirmasiNarasiStillFresh(teks,a,'grafik4'));
  assert.ok(!isKonfirmasiNarasiStillFresh(teks,b,'grafik4'));
  assert.notEqual(versiRekap('grafik4',g,a),versiRekap('grafik4',g,b));
  assert.equal(versiRekap('grafik2',g,a),versiRekap('grafik2',g,b));
  assert.notEqual(versiRekap('grafik4',g,a),versiRekap('grafik4',{...g,dataB:[0,1,6,7,15]},a));
});
test('Pisahkan dokumen simulasi dan abaikan baris tanpa berkas', () => {
  const file = {dokumenNama:'dok.pdf', dokumenFileId:'x', jangkaMenengahStatus:'SUDAH_DILAKSANAKAN',jangkaPanjangStatus:'BELUM_DILAKSANAKAN'};
  const s = ringkasDokumen([file,{...file,dokumenNama:'Dummy_Proper.pdf'},{...file,dokumenFileId:null}],3);
  assert.deepEqual([s.sudahUnggah,s.jumlahSimulasi,s.belumUnggah,s.menengahSudah],[1,1,1,1]);
  assert.equal(ringkasDokumen([file],1,kegiatanDemo('[DEMO] PKP')).jumlahSimulasi,1);
  assert.ok(!kegiatanDemo('PKP Demo'));
});
test('Respons Gemini simulasi tidak dapat menimpa angka dan status', async () => {
  const original = globalThis.fetch;
  const old = process.env.GEMINI_API_KEY;
  try {
    process.env.GEMINI_API_KEY='mock';
    const text=JSON.stringify({poin1:'Penilaian terkonsentrasi pada rentang atas.',poin2:'Jumlah 999',catatanKonfirmasi:'999 YA'});
    globalThis.fetch = async () => Response.json({candidates:[{content:{parts:[{text}]}}]});
    const {item}=await buatPembahasanGrafikWithMeta('grafik4',g);
    assert.equal(item.sumber,'ai');
    assert.equal(item.poin2,faktaGrafik(g).poin2);
    assert.equal(item.catatanKonfirmasi,null);
    delete process.env.GEMINI_API_KEY;
    assert.equal((await buatPembahasanGrafikWithMeta('grafik4',g)).item.sumber,'template');
  } finally {
    globalThis.fetch=original;
    if(old===undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY=old;
  }
});
