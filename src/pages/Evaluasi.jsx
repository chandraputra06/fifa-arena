// 07 Evaluasi & Insight: confusion matrix data uji (sel bisa diklik → baris contohnya), metrik,
// kurva kedalaman latih vs uji dengan celah overfitting, pembanding akurasi, analisis galat (FP/FN menurut
// hasil asli), dan arti temuan untuk FIFA Arena. Semua angka dari GET /api/id3, /api/id3/kedalaman,
// dan /api/id3/galat; web hanya menata.
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Area, CartesianGrid, ComposedChart, LabelList, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Check, ChevronRight, X } from 'lucide-react';
import { useGalat, useId3, useKedalaman } from '../api/hooks.js';
import { cariHalaman } from '../halaman.js';
import { useKurangiGerak } from '../hooks/useKurangiGerak.js';
import { gulirKeId } from '../hooks/useLenis.js';
import { FITUR_INFO } from '../lib/fitur.js';
import { angka, persen } from '../lib/format.js';
import { Muat, gabungQuery } from '../components/Status.jsx';
import { KepalaHalaman, PENGANTAR } from '../components/Kerangka.jsx';
import { KerangkaIsi } from '../components/KerangkaHalaman.jsx';
import { CaraMembaca } from '../components/CaraMembaca.jsx';
import { LanjutLangkah } from '../components/LanjutLangkah.jsx';
import { ChartCard, useTemaGrafik } from '../components/ChartCard.jsx';
import { TabelGain } from '../components/RincianSimpul.jsx';
import { Istilah } from '../components/Glosarium.jsx';

const PATH = '/evaluasi';
const EASE = [0.22, 1, 0.36, 1];
const p2 = (x) => persen(x, 2);

function JudulBagian({ id, judul, children }) {
  return (
    <div className="max-w-[66ch]">
      <h2 id={id} className="text-[1.6rem] leading-tight font-semibold tracking-tight">
        {judul}
      </h2>
      {children && <p className="mt-2 leading-relaxed text-redup">{children}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- A. confusion matrix
const SEL = {
  TP: { asli: 'MENANG', tebak: 'MENANG', benar: true, arti: 'ditebak menang, memang menang' },
  FN: { asli: 'MENANG', tebak: 'TIDAK', benar: false, arti: 'ditebak tidak, ternyata menang' },
  FP: { asli: 'TIDAK', tebak: 'MENANG', benar: false, arti: 'ditebak menang, ternyata tidak' },
  TN: { asli: 'TIDAK', tebak: 'TIDAK', benar: true, arti: 'ditebak tidak, memang tidak' },
};

function SelMatriks({ kode, nilai, aktif, onPilih }) {
  const s = SEL[kode];
  return (
    <button
      type="button"
      onClick={() => onPilih(kode)}
      aria-pressed={aktif}
      aria-label={`${kode}: ${nilai} pertandingan, ${s.arti}. Lihat barisnya.`}
      className={`group relative flex min-h-28 flex-col justify-between rounded-lg border p-3 text-left transition-[border-color,background-color] sm:p-4 ${
        s.benar ? 'bg-teks/[0.07]' : 'border-dashed'
      } ${aktif ? 'border-teks ring-2 ring-teks/20' : s.benar ? 'border-transparent hover:border-teks/40' : 'border-teks/30 hover:border-teks/60'}`}
    >
      <span className="flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold">{kode}</span>
        {s.benar ? <Check className="size-4 text-redup" aria-hidden="true" /> : <X className="size-4 text-redup" aria-hidden="true" />}
      </span>
      <span className="angka text-[2rem] leading-none font-medium sm:text-[2.4rem]">{nilai}</span>
      <span className="text-[0.75rem] leading-snug text-redup">{s.arti}</span>
    </button>
  );
}

function DaftarBaris({ kode, baris }) {
  const [semua, setSemua] = useState(false);
  const tampil = semua ? baris : baris.slice(0, 6);
  return (
    <div className="mt-5 border-t border-garis pt-4">
      <p className="text-sm">
        <span className="font-semibold">{kode}</span>: {SEL[kode].arti}{' '}
        <span className="angka text-redup">({baris.length} pertandingan)</span>
      </p>
      <div className="relative mt-3 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-[0.82rem]">
          <caption className="sr-only">Contoh pertandingan {kode} di data uji</caption>
          <thead>
            <tr className="text-left text-redup">
              <th scope="col" className="py-1.5 font-normal">Pertandingan</th>
              <th scope="col" className="py-1.5 font-normal">Tembakan</th>
              <th scope="col" className="py-1.5 font-normal">Bola</th>
              <th scope="col" className="py-1.5 text-right font-normal">Skor</th>
              <th scope="col" className="py-1.5 text-right font-normal">Hasil asli</th>
            </tr>
          </thead>
          <tbody>
            {tampil.map((b) => (
              <tr key={`${b.kode}-${b.idPemain}`} className="border-t border-garis">
                <td className="py-1.5 pr-3">
                  <span className="block">
                    {b.pemain} <span className="text-redup">vs</span> {b.lawan}
                  </span>
                  <span className="angka text-[0.72rem] text-redup">{b.kode}</span>
                </td>
                <td className="py-1.5 pr-3">
                  {b.fitur.tepat_sasaran} <span className="angka text-[0.72rem] text-redup">{b.mentah.tepat_sasaran}:{b.mentah.tepat_lawan}</span>
                </td>
                <td className="py-1.5 pr-3">
                  {b.fitur.penguasaan_bola} <span className="angka text-[0.72rem] text-redup">{b.mentah.penguasaan_bola}%</span>
                </td>
                <td className="angka py-1.5 text-right">{b.skor}</td>
                <td className={`py-1.5 text-right ${b.hasil === 'SERI' ? 'font-semibold' : ''}`}>{b.hasil}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {baris.length > 6 && (
        <button type="button" onClick={() => setSemua((v) => !v)} className="mt-3 text-sm text-redup underline-offset-4 hover:text-teks hover:underline">
          {semua ? 'Tampilkan 6 saja' : `Tampilkan semua ${baris.length}`}
        </button>
      )}
    </div>
  );
}

function Metrik({ id, label, nilai, arti }) {
  return (
    <div className="border-t border-garis py-3 first:border-t-0 first:pt-0">
      <p className="flex items-baseline justify-between gap-3">
        <Istilah id={id}>{label}</Istilah>
        <span className="angka text-[1.35rem] font-medium">{p2(nilai)}</span>
      </p>
      <p className="mt-0.5 text-[0.8rem] leading-snug text-redup">{arti}</p>
    </div>
  );
}

function BagianMatriks({ uji, galat, sel, setSel }) {
  const tabel = (
    <table className="w-full text-sm">
      <caption className="sr-only">Confusion matrix data uji</caption>
      <thead>
        <tr className="text-left text-redup">
          <th scope="col" className="py-2 font-normal">Asli \ Tebakan</th>
          <th scope="col" className="py-2 text-right font-normal">MENANG</th>
          <th scope="col" className="py-2 text-right font-normal">TIDAK</th>
        </tr>
      </thead>
      <tbody className="angka">
        <tr className="border-t border-garis">
          <th scope="row" className="py-2 text-left font-sans font-normal">MENANG</th>
          <td className="py-2 text-right">TP {uji.TP}</td>
          <td className="py-2 text-right">FN {uji.FN}</td>
        </tr>
        <tr className="border-t border-garis">
          <th scope="row" className="py-2 text-left font-sans font-normal">TIDAK</th>
          <td className="py-2 text-right">FP {uji.FP}</td>
          <td className="py-2 text-right">TN {uji.TN}</td>
        </tr>
      </tbody>
    </table>
  );
  return (
    <section aria-labelledby="judul-akurat" className="mt-10">
      <JudulBagian id="judul-akurat" judul="Seberapa sering tebakannya benar?">
        Pohon kedalaman 2 menebak {uji.n} baris November yang belum pernah dilihatnya. Klik satu sel untuk melihat pertandingannya.
      </JudulBagian>
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ChartCard
          id="matriks"
          className="lg:col-span-8"
          judul="Confusion matrix data uji"
          keterangan={<>Tabel tebakan benar dan salah. Baris: hasil asli. Kolom: tebakan ID3. Sel berisi warna: tebakan benar. Sel bergaris putus-putus: tebakan salah.</>}
          namaFile="confusion-matrix"
          tabel={tabel}
        >
          <div className="grid grid-cols-[auto_1fr_1fr] gap-2 sm:gap-3">
            <span />
            <span className="text-center text-[0.78rem] text-redup">tebakan MENANG</span>
            <span className="text-center text-[0.78rem] text-redup">tebakan TIDAK</span>
            <span className="self-center text-right text-[0.78rem] text-redup [writing-mode:vertical-rl] rotate-180 sm:[writing-mode:initial] sm:rotate-0">
              asli MENANG
            </span>
            <SelMatriks kode="TP" nilai={uji.TP} aktif={sel === 'TP'} onPilih={setSel} />
            <SelMatriks kode="FN" nilai={uji.FN} aktif={sel === 'FN'} onPilih={setSel} />
            <span className="self-center text-right text-[0.78rem] text-redup [writing-mode:vertical-rl] rotate-180 sm:[writing-mode:initial] sm:rotate-0">
              asli TIDAK
            </span>
            <SelMatriks kode="FP" nilai={uji.FP} aktif={sel === 'FP'} onPilih={setSel} />
            <SelMatriks kode="TN" nilai={uji.TN} aktif={sel === 'TN'} onPilih={setSel} />
          </div>
          <AnimatePresence initial={false} mode="wait">
            {sel && (
              <motion.div key={sel} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE }}>
                <DaftarBaris kode={sel} baris={galat.sel[sel]} />
              </motion.div>
            )}
          </AnimatePresence>
        </ChartCard>
        <div className="rounded-xl border border-garis bg-panel p-5 sm:p-6 lg:col-span-4">
          <h3 className="text-[1.05rem] font-semibold">Empat ukuran dari matriks yang sama</h3>
          <div className="mt-4">
            <Metrik id="akurasi" label="Akurasi" nilai={uji.akurasi} arti="Dari semua tebakan, berapa yang benar." />
            <Metrik id="presisi" label="Presisi" nilai={uji.presisi} arti="Saat ID3 bilang MENANG, berapa yang benar-benar menang." />
            <Metrik id="recall" label="Recall" nilai={uji.recall} arti="Dari semua yang menang, berapa yang berhasil ditebak." />
            <Metrik id="f1" label="F1-score" nilai={uji.f1} arti="Presisi dan recall digabung menjadi satu angka." />
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- B. kurva kedalaman + pembanding
const labelPohon = (k) => (k.maksKedalaman == null ? 'Penuh' : String(k.maksKedalaman));

function TooltipKurva({ active, payload }) {
  if (!active || !payload?.length) return null;
  const k = payload[0].payload;
  return (
    <div className="rounded-lg border border-garis bg-panel px-3 py-2 text-[0.8rem] text-teks shadow-xl shadow-carbon/40">
      <p className="font-semibold">
        {k.maksKedalaman == null ? 'Pohon penuh' : `Kedalaman ${k.maksKedalaman}`}
        {k.dipakai && <span className="ml-1.5 font-normal text-redup">(dipakai)</span>}
      </p>
      <p className="angka text-redup">
        {k.simpul} simpul, {k.daun} daun
      </p>
      <p className="mt-1.5 flex items-center gap-2">
        <span className="inline-block h-0.5 w-3 rounded-full bg-seri-latih" aria-hidden="true" /> latih <span className="angka ml-auto">{p2(k.akurasiLatih)}</span>
      </p>
      <p className="flex items-center gap-2">
        <span className="inline-block h-0.5 w-3 rounded-full bg-seri-uji" aria-hidden="true" /> uji <span className="angka ml-auto">{p2(k.akurasiUji)}</span>
      </p>
      <p className="mt-1 text-redup">
        celah <span className="angka">{angka(k.celah * 100, 2)}</span> poin
      </p>
    </div>
  );
}

function KurvaKedalaman({ kurva }) {
  const { palet, animasi } = useTemaGrafik();
  const data = kurva.map((k) => ({ ...k, x: labelPohon(k), rentang: [k.akurasiUji, k.akurasiLatih] }));
  const dipakai = data.find((k) => k.dipakai);
  const ujung = data.length - 1;
  const labelUjung = (nama, warna) =>
    function LabelUjung({ x, y, index }) {
      if (index !== ujung) return null;
      return (
        <g>
          <text x={x + 10} y={y} dy={nama === 'latih' ? -6 : 14} fill={palet.teks} fontSize={12} textAnchor="start">
            <tspan fill={warna}>●</tspan> {nama}
          </text>
        </g>
      );
    };
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 20, right: 58, bottom: 8, left: 0 }}>
          <CartesianGrid stroke={palet.grid} vertical={false} />
          <XAxis dataKey="x" stroke={palet.sumbu} tick={{ fill: palet.teksRedup, fontSize: 12 }} tickLine={false} label={{ value: 'maks kedalaman', position: 'insideBottomRight', offset: -4, fill: palet.teksRedup, fontSize: 11 }} height={40} />
          <YAxis
            domain={[0.55, 0.85]}
            ticks={[0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85]}
            tickFormatter={(v) => `${Math.round(v * 100)}%`}
            stroke={palet.sumbu}
            tick={{ fill: palet.teksRedup, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <Tooltip content={<TooltipKurva />} cursor={{ stroke: palet.sumbu, strokeWidth: 1 }} />
          <Area dataKey="rentang" stroke="none" fill={palet.celah} fillOpacity={0.3} isAnimationActive={animasi} activeDot={false} />
          {dipakai && (
            <ReferenceLine x={dipakai.x} stroke={palet.teksRedup} strokeDasharray="3 3" label={{ value: 'dipakai', position: 'top', fill: palet.teksRedup, fontSize: 11 }} />
          )}
          <Line dataKey="akurasiLatih" name="latih" stroke={palet.seriLatih} strokeWidth={2} dot={{ r: 4, fill: palet.seriLatih, stroke: palet.permukaan, strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={animasi} animationDuration={900}>
            <LabelList content={labelUjung('latih', palet.seriLatih)} />
          </Line>
          <Line dataKey="akurasiUji" name="uji" stroke={palet.seriUji} strokeWidth={2} dot={{ r: 4, fill: palet.seriUji, stroke: palet.permukaan, strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={animasi} animationDuration={900}>
            <LabelList content={labelUjung('uji', palet.seriUji)} />
          </Line>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function BarPembanding({ daftar }) {
  const kurangiGerak = useKurangiGerak();
  return (
    <ul className="space-y-4">
      {daftar.map((d) => (
        <li key={d.nama}>
          <p className="flex items-baseline justify-between gap-3 text-sm">
            <span className={d.dipakai ? 'font-semibold' : ''}>
              {d.nama}
              {d.dipakai && <span className="ml-1.5 font-normal text-redup">(dipakai)</span>}
            </span>
            <span className="angka">{p2(d.nilai)}</span>
          </p>
          <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-jalur" aria-hidden="true">
            <motion.span
              className={`block h-full rounded-full ${d.dipakai ? 'bg-teks' : 'bg-teks/35'}`}
              initial={{ width: kurangiGerak ? `${d.nilai * 100}%` : 0 }}
              whileInView={{ width: `${d.nilai * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: EASE }}
            />
          </span>
          <p className="mt-1 text-[0.78rem] leading-snug text-redup">{d.arti}</p>
        </li>
      ))}
    </ul>
  );
}

function BagianKedalaman({ kurva, tafsiran, id3 }) {
  const { pembanding } = id3;
  const tabel = (
    <table className="w-full text-sm">
      <caption className="sr-only">Akurasi latih dan uji per kedalaman</caption>
      <thead>
        <tr className="text-left text-redup">
          <th scope="col" className="py-2 font-normal">Pohon</th>
          <th scope="col" className="py-2 text-right font-normal">Simpul</th>
          <th scope="col" className="py-2 text-right font-normal">Daun</th>
          <th scope="col" className="py-2 text-right font-normal">Latih</th>
          <th scope="col" className="py-2 text-right font-normal">Uji</th>
        </tr>
      </thead>
      <tbody className="angka">
        {kurva.map((k) => (
          <tr key={k.nama} className={`border-t border-garis ${k.dipakai ? 'font-semibold' : ''}`}>
            <th scope="row" className="py-2 text-left font-sans font-normal">
              {k.nama}
            </th>
            <td className="py-2 text-right">{k.simpul}</td>
            <td className="py-2 text-right">{k.daun}</td>
            <td className="py-2 text-right">{p2(k.akurasiLatih)}</td>
            <td className="py-2 text-right">{p2(k.akurasiUji)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  const daftar = [
    { nama: 'Tebak selalu TIDAK', nilai: pembanding.tebakMayoritas.akurasiUji, arti: 'Tanpa model: selalu tebak kelas terbanyak.' },
    {
      nama: 'ID3 tanpa statistik match',
      nilai: pembanding.tanpaStatistikMatch.uji.akurasi,
      arti: `Hanya ${pembanding.tanpaStatistikMatch.fitur.map((f) => FITUR_INFO[f].label.toLowerCase()).join(' dan ')}.`,
    },
    { nama: 'ID3 kedalaman 2', nilai: id3.uji.akurasi, arti: `${id3.jumlahAturan} aturan.`, dipakai: true },
    { nama: 'ID3 pohon penuh', nilai: pembanding.pohonPenuh.uji.akurasi, arti: `${pembanding.pohonPenuh.jumlahAturan} aturan.` },
  ];
  return (
    <section aria-labelledby="judul-dalam" className="mt-16">
      <JudulBagian id="judul-dalam" judul="Apakah pohon yang lebih dalam lebih baik?">
        Makin dalam pohonnya, makin cocok dengan data latih (bahan belajar). Tapi apakah ia juga makin benar saat ujian (data uji)?
      </JudulBagian>
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ChartCard
          id="kurva-kedalaman"
          className="lg:col-span-7"
          judul="Akurasi latih dan uji per kedalaman"
          keterangan={
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 rounded-full bg-seri-latih" aria-hidden="true" /> latih (Sep–Okt)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 rounded-full bg-seri-uji" aria-hidden="true" /> uji (November)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block size-3 rounded-sm bg-redup/40" aria-hidden="true" /> celah
              </span>
            </span>
          }
          namaFile="kurva-kedalaman"
          tabel={tabel}
        >
          <KurvaKedalaman kurva={kurva} />
          <p className="mt-3 text-sm leading-relaxed text-redup">{tafsiran}</p>
        </ChartCard>
        <ChartCard id="pembanding" className="lg:col-span-5" judul="Akurasi uji dibanding cara lain" namaFile="pembanding-akurasi">
          <BarPembanding daftar={daftar} />
        </ChartCard>
      </div>
      <KotakPohonTerbesar id3={id3} />
    </section>
  );
}

// ---------------------------------------------------------------- B2. kenapa tidak pakai pohon terbesar
function PapanAturan({ jumlah }) {
  // satu kotak kecil = satu aturan (daun); membuat 9 lawan 79 langsung terasa
  return (
    <span className="flex max-w-[15rem] flex-wrap gap-[3px]" aria-hidden="true">
      {Array.from({ length: jumlah }, (_, i) => (
        <span key={i} className="size-[7px] rounded-[2px] bg-teks/45" />
      ))}
    </span>
  );
}

function KotakPohonTerbesar({ id3 }) {
  const penuh = id3.pembanding.pohonPenuh;
  const baris = [
    { nama: 'Pohon kecil (dipakai)', aturan: id3.jumlahAturan, latih: id3.latih.akurasi, uji: id3.uji.akurasi, dipakai: true },
    { nama: 'Pohon terbesar', aturan: penuh.jumlahAturan, latih: penuh.latih.akurasi, uji: penuh.uji.akurasi },
  ];
  return (
    <section aria-labelledby="judul-terbesar" className="mt-5 rounded-xl border border-garis bg-panel p-5 sm:p-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
        <div className="max-w-[64ch]">
          <h3 id="judul-terbesar" className="text-[1.2rem] leading-snug font-semibold">
            Kenapa tidak pakai pohon yang paling akurat?
          </h3>
          <div className="mt-3 space-y-3 leading-relaxed">
            <p>
              Pohon terbesar memang menebak sedikit lebih tepat: <span className="angka">{p2(penuh.uji.akurasi)}</span> berbanding{' '}
              <span className="angka">{p2(id3.uji.akurasi)}</span>. Artinya, dari setiap 1.000 pertandingan, ia hanya benar sekitar{' '}
              <span className="angka">{Math.round(penuh.selisihUjiPer1000)}</span> kali lebih banyak.
            </p>
            <p className="text-redup">
              Untuk selisih sekecil itu, ia butuh <span className="angka text-teks">{penuh.jumlahAturan}</span> aturan. Banyak aturannya hanya
              dipelajari dari segelintir pertandingan. Ibaratnya murid yang menghafal soal latihan: nilai latihannya naik, tetapi nilai
              ujiannya hampir tidak berubah.
            </p>
            <p className="text-redup">
              Pohon kecil kami cukup memakai <span className="angka text-teks">{id3.jumlahAturan}</span> aturan, yang bisa diingat dalam satu
              kalimat: <span className="text-teks">&ldquo;Kalau tembakan tepat sasaranmu lebih banyak dari lawan, kemungkinan besar kamu menang.&rdquo;</span>{' '}
              Hasilnya hampir sama bagusnya, tetapi jauh lebih mudah dipahami pemain. Karena itu kami memilih pohon kecil.
            </p>
          </div>
        </div>
        <ul className="space-y-5 self-start lg:border-l lg:border-garis lg:pl-8" aria-label="Pohon kecil dan pohon terbesar">
          {baris.map((b) => (
            <li key={b.nama}>
              <p className="flex items-baseline justify-between gap-3 text-sm">
                <span className={b.dipakai ? 'font-semibold' : ''}>{b.nama}</span>
                <span className="angka text-[1.25rem] font-medium">{p2(b.uji)}</span>
              </p>
              <p className="mb-2 text-[0.75rem] text-redup">
                benar di data uji, <span className="angka">{b.aturan}</span> aturan
              </p>
              <PapanAturan jumlah={b.aturan} />
            </li>
          ))}
        </ul>
      </div>
      <details className="group mt-6 border-t border-garis pt-4">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm text-redup hover:text-teks [&::-webkit-details-marker]:hidden">
          <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden="true" />
          Detail teknis
        </summary>
        <div className="mt-4 grid grid-cols-1 gap-5 text-sm leading-relaxed md:grid-cols-2">
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[22rem]">
              <caption className="sr-only">Akurasi latih dan uji pohon kecil dan pohon terbesar</caption>
              <thead>
                <tr className="text-left text-redup">
                  <th scope="col" className="py-1.5 font-normal">Pohon</th>
                  <th scope="col" className="py-1.5 text-right font-normal">Daun</th>
                  <th scope="col" className="py-1.5 text-right font-normal">Akurasi latih</th>
                  <th scope="col" className="py-1.5 text-right font-normal">Akurasi uji</th>
                </tr>
              </thead>
              <tbody className="angka">
                {baris.map((b) => (
                  <tr key={b.nama} className="border-t border-garis">
                    <th scope="row" className="py-1.5 text-left font-sans font-normal">{b.nama}</th>
                    <td className="py-1.5 text-right">{b.aturan}</td>
                    <td className="py-1.5 text-right">{p2(b.latih)}</td>
                    <td className="py-1.5 text-right">{p2(b.uji)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-redup marker:text-redup/60">
            <li>
              <Istilah id="overfitting">Overfitting</Istilah> (terlalu menghafal data latih): pohon terbesar unggul jauh di akurasi latih (
              <span className="angka">{p2(penuh.latih.akurasi)}</span>), tetapi di data uji hanya{' '}
              <span className="angka">{penuh.tambahanBenarUji}</span> pertandingan lebih banyak yang tertebak benar dari{' '}
              <span className="angka">{id3.uji.n}</span>.
            </li>
            <li>
              <span className="angka">{penuh.daunKecil.jumlah}</span> dari <span className="angka">{penuh.statistik.daun}</span> daun pohon
              terbesar dipelajari dari kurang dari <span className="angka">{penuh.daunKecil.batasBaris}</span> baris latih.
            </li>
            <li>
              Selisih akurasi uji: <span className="angka">{angka(penuh.selisihUjiPer1000, 2)}</span> per 1.000 pertandingan.
            </li>
          </ul>
        </div>
      </details>
    </section>
  );
}

// ---------------------------------------------------------------- C. galat
const WARNA_HASIL = { MENANG: 'bg-bola-menang', SERI: 'bg-teks/60', KALAH: 'bg-teks/25' };

function PitaKomposisi({ komposisi, jumlah }) {
  const isi = ['MENANG', 'SERI', 'KALAH'].filter((h) => komposisi[h] > 0);
  return (
    <div>
      <div className="flex h-9 gap-0.5 overflow-hidden rounded-md" aria-hidden="true">
        {isi.map((h) => (
          <motion.span
            key={h}
            className={`flex items-center justify-center text-[0.78rem] font-medium ${WARNA_HASIL[h]} ${h === 'MENANG' ? 'text-bola-menang-teks' : h === 'SERI' ? 'text-latar' : 'text-teks'}`}
            initial={{ flexGrow: 0 }}
            whileInView={{ flexGrow: komposisi[h] }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: EASE }}
            style={{ flexBasis: 0 }}
          >
            <span className="angka truncate px-1">{komposisi[h]}</span>
          </motion.span>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.8rem]">
        {isi.map((h) => (
          <span key={h} className="inline-flex items-center gap-1.5">
            <span className={`inline-block size-2.5 rounded-sm ${WARNA_HASIL[h]}`} aria-hidden="true" />
            {h} <span className="angka text-redup">{komposisi[h]}</span>
          </span>
        ))}
        <span className="sr-only">dari {jumlah}</span>
      </p>
    </div>
  );
}

function BagianGalat({ galat, onLihat }) {
  return (
    <section aria-labelledby="judul-galat" className="mt-16">
      <JudulBagian id="judul-galat" judul="Kapan ID3 salah?">
        Label TIDAK menggabungkan SERI dan KALAH. Jadi, untuk tebakan yang salah, kita lihat hasil asli pertandingannya.
      </JudulBagian>
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
        {[
          ['FP', 'Ditebak MENANG, ternyata tidak', 'tebakan menang yang salah', galat.FP],
          ['FN', 'Ditebak TIDAK, ternyata menang', 'kemenangan yang tidak tertebak', galat.FN],
        ].map(([kode, judul, arti, g]) => (
          <div key={kode} className="flex flex-col rounded-xl border border-garis bg-panel p-5 sm:p-6">
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{judul}</span>
              <span className="angka text-[1.6rem] font-medium">{g.jumlah}</span>
            </p>
            <p className="mb-4 text-sm text-redup">
              Hasil asli dari {kode} ({arti}) di data uji
            </p>
            <PitaKomposisi komposisi={g.komposisi} jumlah={g.jumlah} />
            <button type="button" onClick={() => onLihat(kode)} className="mt-auto self-start pt-4 text-sm text-redup underline-offset-4 hover:text-teks hover:underline">
              Lihat baris {kode} di confusion matrix
            </button>
          </div>
        ))}
      </div>
      <p className="mt-5 max-w-[66ch] border-l-2 border-teks/40 pl-3 leading-relaxed">
        {galat.tafsiran}{' '}
        <span className="text-redup">
          Di data latih ada <span className="angka">{galat.seriLatih}</span> baris SERI yang ikut berlabel TIDAK.
        </span>
      </p>
    </section>
  );
}

// ---------------------------------------------------------------- D. insight
function BagianInsight({ id3 }) {
  const rating = id3.gainAkar.find((g) => g.atribut === 'keunggulan_rating');
  const akar = id3.gainAkar.find((g) => g.atribut === id3.akar);
  const paling = [...id3.evaluasiAturan].sort((a, b) => b.keyakinanLatih - a.keyakinanLatih);
  const menangTerkuat = paling.find((a) => a.kelas === 'MENANG');
  const tanpa = id3.pembanding.tanpaStatistikMatch.uji.akurasi;
  const dasar = id3.pembanding.tebakMayoritas.akurasiUji;
  return (
    <section aria-labelledby="judul-insight" className="mt-16">
      <JudulBagian id="judul-insight" judul="Apa artinya untuk FIFA Arena?" />
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-garis bg-panel p-5 sm:p-6 lg:col-span-5">
          <h3 className="text-[1.05rem] font-semibold">Bukan pay-to-win (menang karena membayar)</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-redup">
            Pertanyaan &ldquo;skuad lebih mahal?&rdquo; hanya menghapus <span className="angka text-teks">{angka(rating.gain, 4)}</span> kebingungan.
            Pertanyaan tembakan tepat sasaran menghapus <span className="angka text-teks">{angka(akar.gain, 4)}</span>. Yang menentukan menang
            adalah cara bermain, bukan uang yang dibelanjakan.
          </p>
          <div className="mt-4 border-t border-garis pt-4">
            <TabelGain daftar={id3.gainAkar} pemenang={id3.akar} hInduk={id3.entropyAkar} />
          </div>
        </div>
        <div className="grid gap-5 lg:col-span-7">
          <div className="rounded-xl border border-garis bg-panel p-5 sm:p-6">
            <h3 className="text-[1.05rem] font-semibold">Usulan untuk Match Insight</h3>
            <ul className="mt-3 space-y-3 text-sm leading-relaxed">
              <li>
                <span className="font-medium">Satu kalimat setelah pertandingan.</span>{' '}
                <span className="text-redup">Tampilkan aturan yang dilewati pemain, misalnya: “{menangTerkuat.kalimat}”</span>
              </li>
              <li>
                <span className="font-medium">Tunjukkan tingkat yakinnya.</span>{' '}
                <span className="text-redup">
                  Aturan {persen(paling[0].keyakinanLatih, 1)} dan aturan {persen(paling.at(-1).keyakinanLatih, 1)} tidak boleh terdengar sama pasti. Untuk aturan
                  yang ragu, katakan “pertandingan ini bisa ke mana saja”.
                </span>
              </li>
              <li>
                <span className="font-medium">Latih akurasi tembakan, bukan beli pemain.</span>{' '}
                <span className="text-redup">Saran latihan sebaiknya tentang membuat tembakan yang tepat sasaran.</span>
              </li>
            </ul>
          </div>
          <div className="rounded-xl border border-garis bg-panel p-5 sm:p-6">
            <h3 className="text-[1.05rem] font-semibold">Keterbatasan</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-redup marker:text-redup/60">
              <li>
                Tembakan dan penguasaan bola baru diketahui setelah pertandingan selesai. Jadi pohon ini menjelaskan hasil, bukan meramal sebelum
                kick-off. Tanpa kedua angka itu, akurasinya hanya {p2(tanpa)}. Itu bahkan di bawah tebakan asal &ldquo;selalu TIDAK&rdquo; ({p2(dasar)}).
              </li>
              <li>SERI dan KALAH digabung menjadi TIDAK. Jadi pohon tidak bisa membedakan seri dari kalah.</li>
              <li>Angka sudah dijadikan kategori. Selisih tipis (tembakan 5 lawan 4) dan selisih besar (9 lawan 2) dianggap sama.</li>
              <li>Data FIFA Arena fiktif, dan data ujinya hanya satu bulan (November).</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- halaman
function Isi({ id3, kedalaman, galat }) {
  const [sel, setSel] = useState(null);
  return (
    <>
      <BagianMatriks uji={id3.uji} galat={galat} sel={sel} setSel={(k) => setSel((s) => (s === k ? null : k))} />
      <BagianKedalaman kurva={kedalaman.kurva} tafsiran={kedalaman.tafsiran} id3={id3} />
      <BagianGalat
        galat={galat}
        onLihat={(k) => {
          setSel(k);
          gulirKeId('matriks');
        }}
      />
      <BagianInsight id3={id3} />
    </>
  );
}

export default function Evaluasi() {
  const halaman = cariHalaman(PATH);
  const query = gabungQuery(useId3(), useKedalaman(), useGalat());
  return (
    <>
      <KepalaHalaman halaman={halaman} pengantar={PENGANTAR[PATH]} />
      <CaraMembaca path={PATH} className="mt-8" />
      <Muat query={query} kerangka={<KerangkaIsi path={PATH} />}>
        {([id3, kedalaman, galat]) => <Isi id3={id3} kedalaman={kedalaman} galat={galat} />}
      </Muat>
      <LanjutLangkah path={PATH} />
    </>
  );
}
