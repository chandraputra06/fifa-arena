// 02 Kasus & Data: masalah Match Insight, dari 544 pertandingan ke 1.088 baris, pengubah mentah → kategori
// (slider), 10 baris contoh, distribusi fitur, dan garis waktu pembagian latih/uji.
// Kategori pada slider dibaca dari tabel lookup GET /api/data → pratinjau (dihitung server dengan fungsi
// diskretisasi yang sama dengan data), jadi web tidak menyimpan aturan diskretisasinya sendiri.
import { useState } from 'react';
import { Slider, Tabs } from 'radix-ui';
import { motion } from 'motion/react';
import { Minus, Plus } from 'lucide-react';
import { useData } from '../api/hooks.js';
import { cariHalaman } from '../halaman.js';
import { FITUR_INFO, URUTAN_FITUR, urutkanNilai } from '../lib/fitur.js';
import { bulat, tandaPlus } from '../lib/format.js';
import { Muat } from '../components/Status.jsx';
import { KepalaHalaman, PENGANTAR } from '../components/Kerangka.jsx';
import { KerangkaIsi } from '../components/KerangkaHalaman.jsx';
import { CaraMembaca } from '../components/CaraMembaca.jsx';
import { LanjutLangkah } from '../components/LanjutLangkah.jsx';
import { ChartCard } from '../components/ChartCard.jsx';
import { Istilah } from '../components/Glosarium.jsx';

const PATH = '/data';
const EASE = [0.22, 1, 0.36, 1];

const kategoriDi = (pratinjau, x) => pratinjau.titik.find((t) => Math.abs(t.x - x) < 1e-9)?.kategori ?? '–';

// ---------------------------------------------------------------- A. dari pertandingan ke baris
function AlurData({ data }) {
  const { kpi, hasilAsli, split } = data;
  const lt = hasilAsli.latih;
  return (
    <section aria-labelledby="judul-alur" className="mt-12">
      <h2 id="judul-alur" className="sr-only">Dari pertandingan ke baris</h2>
      <ol className="grid gap-px overflow-hidden rounded-xl border border-garis bg-garis md:grid-cols-3">
        <li className="bg-panel p-5 sm:p-6">
          <p className="angka text-[2rem] leading-none font-medium">{bulat(kpi.match)}</p>
          <p className="mt-2 font-medium">pertandingan</p>
          <p className="mt-1 text-sm leading-relaxed text-redup">
            Satu lawan satu, {tanggal(split.periodeLatih.awal)} sampai {tanggal(split.periodeUji.akhir)} {split.periodeUji.akhir.slice(0, 4)}.
          </p>
        </li>
        <li className="bg-panel p-5 sm:p-6">
          <p className="angka text-[2rem] leading-none font-medium">{bulat(kpi.baris)}</p>
          <p className="mt-2 font-medium">baris</p>
          <p className="mt-1 text-sm leading-relaxed text-redup">
            Setiap pertandingan dilihat dari sisi kedua pemain. Jadi satu pertandingan menjadi dua baris yang saling berlawanan.
          </p>
        </li>
        <li className="bg-panel p-5 sm:p-6">
          <p className="angka text-[2rem] leading-none font-medium">
            {kpi.fitur} <span className="text-redup">+</span> 1
          </p>
          <p className="mt-2 font-medium">
            <Istilah id="fitur">fitur</Istilah> dan <Istilah id="label">label</Istilah>
          </p>
          <p className="mt-1 text-sm leading-relaxed text-redup">
            Fitur adalah hal yang ditanyakan, label adalah jawaban yang ingin ditebak. Label MENANG hanya untuk yang menang. SERI dan KALAH
            digabung menjadi TIDAK. Di data latih: {bulat(lt.MENANG)} menang,{' '}
            {bulat(lt.SERI)} seri, {bulat(lt.KALAH)} kalah, jadi {bulat(split.latih - split.latihMenang)} baris berlabel TIDAK.
          </p>
        </li>
      </ol>
    </section>
  );
}

// ---------------------------------------------------------------- B. pengubah mentah → kategori
// Pita kategori di atas slider: zona tiap kategori digambar proporsional (zona tengah memang sempit),
// labelnya di bawah pita pada titik tengah zona supaya tidak terpotong. Zona aktif disorot.
function PitaZona({ min, maks, zona, aktif }) {
  const posisi = (x) => ((x - min) / (maks - min)) * 100;
  return (
    <div aria-hidden="true">
      <div className="flex h-3 overflow-hidden rounded-full">
        {zona.map((z) => (
          <div
            key={z.kategori}
            style={{ width: `${posisi(z.sampai) - posisi(z.dari)}%` }}
            className={`border-l-2 border-panel transition-colors duration-200 first:border-l-0 ${
              z.kategori === aktif ? 'bg-lime cetak:bg-isi' : 'bg-teks/12'
            }`}
          />
        ))}
      </div>
      <div className="relative mt-1.5 h-4 text-[0.72rem]">
        {zona.map((z, i) => (
          <span
            key={z.kategori}
            // zona pinggir rata ke ujung pita, zona tengah di titik tengahnya
            style={i === 0 ? { left: 0 } : i === zona.length - 1 ? { right: 0 } : { left: `${(posisi(z.dari) + posisi(z.sampai)) / 2}%` }}
            className={`absolute whitespace-nowrap transition-colors ${i > 0 && i < zona.length - 1 ? '-translate-x-1/2' : ''} ${
              z.kategori === aktif ? 'font-semibold text-teks' : 'text-redup'
            }`}
          >
            {z.kategori}
          </span>
        ))}
      </div>
    </div>
  );
}

function Penggeser({ label, nilai, onUbah, min, maks, langkah, teksNilai }) {
  return (
    <Slider.Root
      value={[nilai]}
      onValueChange={([v]) => onUbah(v)}
      min={min}
      max={maks}
      step={langkah}
      className="relative mt-3 flex h-6 w-full touch-none items-center select-none"
    >
      <Slider.Track className="relative h-1.5 grow rounded-full bg-jalur">
        <Slider.Range className="absolute h-full rounded-full bg-teks/40" />
      </Slider.Track>
      <Slider.Thumb
        aria-label={label}
        aria-valuetext={teksNilai}
        className="block size-5 rounded-full border-2 border-teks bg-latar shadow transition-transform hover:scale-110"
      />
    </Slider.Root>
  );
}

function KartuPengubah({ judul, pertanyaan, sumber, children, kategori, dariLawan, syarat }) {
  return (
    <section aria-label={judul} className="flex flex-col rounded-xl border border-garis bg-panel p-5 sm:p-6">
      <h3 className="text-[1.05rem] font-semibold">{pertanyaan}</h3>
      <p className="mt-1 text-sm leading-relaxed text-redup">{sumber}</p>
      <div className="mt-5">{children}</div>
      <div className="mt-5 flex items-baseline justify-between gap-3 border-t border-garis pt-4" aria-live="polite">
        <span className="text-sm text-redup">Jadi kategori</span>
        <motion.span
          key={kategori}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: EASE }}
          className="text-[1.35rem] font-semibold"
        >
          {kategori}
        </motion.span>
      </div>
      <p className="mt-1 text-right text-[0.82rem] text-redup">Lawan di pertandingan yang sama: {dariLawan}</p>
      <ul className="mt-4 space-y-1 text-[0.82rem]">
        {syarat.map((s) => (
          <li key={s.nilai} className={`flex justify-between gap-3 ${s.nilai === kategori ? 'text-teks' : 'text-redup'}`}>
            <span className={s.nilai === kategori ? 'font-medium' : ''}>{s.nilai}</span>
            <span className="angka">{s.syarat}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Tiga zona dari dua ambang (API): [min, ambang₁], [ambang₁, ambang₂], [ambang₂, maks].
function zonaDari(p) {
  const [a1, a2] = p.ambang;
  const tengah = (a1 + a2) / 2;
  return [
    { kategori: kategoriDi(p, p.min), dari: p.min, sampai: a1 },
    { kategori: kategoriDi(p, Math.round(tengah / p.langkah) * p.langkah), dari: a1, sampai: a2 },
    { kategori: kategoriDi(p, p.maks), dari: a2, sampai: p.maks },
  ];
}

function PengubahRating({ data }) {
  const p = data.pratinjau.keunggulan_rating;
  const d = data.diskretisasi.find((x) => x.fitur === 'keunggulan_rating');
  const [nilai, setNilai] = useState(1.5);
  const kategori = kategoriDi(p, nilai);
  const teks = `${tandaPlus(nilai, 1)} poin`;
  return (
    <KartuPengubah
      judul="Keunggulan rating"
      pertanyaan={d.pertanyaan}
      sumber="Rating skuad = rata-rata rating semua kartu pemain. Yang dibandingkan adalah selisihnya dengan lawan."
      kategori={kategori}
      dariLawan={`${tandaPlus(-nilai, 1)} → ${kategoriDi(p, -nilai)}`}
      syarat={urutkanNilai('keunggulan_rating', d.nilai, (s) => s.nilai)}
    >
      <p className="flex items-baseline justify-between">
        <span className="text-sm text-redup">Selisih rating</span>
        <span className="angka text-[1.6rem] font-medium">{teks}</span>
      </p>
      <div className="mt-3">
        <PitaZona min={p.min} maks={p.maks} zona={zonaDari(p)} aktif={kategori} />
        <Penggeser label="Selisih rating dengan lawan" nilai={nilai} onUbah={setNilai} min={p.min} maks={p.maks} langkah={p.langkah} teksNilai={`${teks}, ${kategori}`} />
        <p className="angka mt-1 flex justify-between text-[0.75rem] text-redup">
          <span>{tandaPlus(p.min, 0)}</span>
          <span>0</span>
          <span>{tandaPlus(p.maks, 0)}</span>
        </p>
      </div>
    </KartuPengubah>
  );
}

function PengubahBola({ data }) {
  const p = data.pratinjau.penguasaan_bola;
  const d = data.diskretisasi.find((x) => x.fitur === 'penguasaan_bola');
  const [nilai, setNilai] = useState(52);
  const kategori = kategoriDi(p, nilai);
  return (
    <KartuPengubah
      judul="Penguasaan bola"
      pertanyaan={d.pertanyaan}
      sumber="Persentase waktu bola dikuasai. Kedua pemain selalu berjumlah 100%."
      kategori={kategori}
      dariLawan={`${bulat(100 - nilai)}% → ${kategoriDi(p, 100 - nilai)}`}
      syarat={urutkanNilai('penguasaan_bola', d.nilai, (s) => s.nilai)}
    >
      <p className="flex items-baseline justify-between">
        <span className="text-sm text-redup">Penguasaan bola</span>
        <span className="angka text-[1.6rem] font-medium">{bulat(nilai)}%</span>
      </p>
      <div className="mt-3">
        <PitaZona min={p.min} maks={p.maks} zona={zonaDari(p)} aktif={kategori} />
        <Penggeser label="Penguasaan bola" nilai={nilai} onUbah={setNilai} min={p.min} maks={p.maks} langkah={p.langkah} teksNilai={`${nilai} persen, ${kategori}`} />
        <p className="angka mt-1 flex justify-between text-[0.75rem] text-redup">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </p>
      </div>
    </KartuPengubah>
  );
}

function Penghitung({ label, nilai, onUbah, min, maks }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 text-sm text-redup">{label}</span>
      <button
        type="button"
        onClick={() => onUbah(Math.max(min, nilai - 1))}
        disabled={nilai <= min}
        aria-label={`Kurangi tembakan ${label}`}
        className="inline-flex size-8 items-center justify-center rounded-md border border-garis hover:bg-teks/5 disabled:opacity-40"
      >
        <Minus className="size-3.5" aria-hidden="true" />
      </button>
      <span className="angka w-7 text-center text-[1.3rem] font-medium" aria-live="polite">
        {nilai}
      </span>
      <button
        type="button"
        onClick={() => onUbah(Math.min(maks, nilai + 1))}
        disabled={nilai >= maks}
        aria-label={`Tambah tembakan ${label}`}
        className="inline-flex size-8 items-center justify-center rounded-md border border-garis hover:bg-teks/5 disabled:opacity-40"
      >
        <Plus className="size-3.5" aria-hidden="true" />
      </button>
      <span className="flex min-w-0 flex-1 flex-wrap gap-[3px]" aria-hidden="true">
        {Array.from({ length: nilai }, (_, i) => (
          <span key={i} className="size-2 rounded-full bg-teks/50" />
        ))}
      </span>
    </div>
  );
}

function PengubahTepat({ data }) {
  const p = data.pratinjau.tepat_sasaran;
  const d = data.diskretisasi.find((x) => x.fitur === 'tepat_sasaran');
  const [milikmu, setMilikmu] = useState(4);
  const [lawan, setLawan] = useState(3);
  const kategori = kategoriDi(p, milikmu - lawan);
  return (
    <KartuPengubah
      judul="Tembakan tepat sasaran"
      pertanyaan={d.pertanyaan}
      sumber="Tembakan yang mengarah ke gawang, dibandingkan dengan milik lawan di pertandingan yang sama."
      kategori={kategori}
      dariLawan={`${lawan} vs ${milikmu} → ${kategoriDi(p, lawan - milikmu)}`}
      syarat={urutkanNilai('tepat_sasaran', d.nilai, (s) => s.nilai)}
    >
      <div className="space-y-3">
        <Penghitung label="Milikmu" nilai={milikmu} onUbah={setMilikmu} min={p.min} maks={p.maks} />
        <Penghitung label="Lawan" nilai={lawan} onUbah={setLawan} min={p.min} maks={p.maks} />
      </div>
    </KartuPengubah>
  );
}

function Pengubah({ data }) {
  return (
    <section aria-labelledby="judul-pengubah" className="mt-16">
      <h2 id="judul-pengubah" className="text-[1.6rem] leading-tight font-semibold tracking-tight">
        Angka mentah menjadi kategori
      </h2>
      <p className="mt-2 max-w-[64ch] leading-relaxed text-redup">
        ID3 hanya bisa bekerja dengan kategori. Jadi angka mentah dipotong di batas tertentu. Ini disebut{' '}
        <Istilah id="diskretisasi">diskretisasi</Istilah> (mengubah angka menjadi kelompok). Geser slider dan lihat kapan kategorinya
        berganti. Mode pertandingan sudah berupa kategori: RANKED, FRIENDLY, atau TURNAMEN.
      </p>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <PengubahRating data={data} />
        <PengubahBola data={data} />
        <PengubahTepat data={data} />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- C. 10 baris contoh
function SelKategori({ mentah, kategori }) {
  return (
    <td className="px-3 py-2.5 whitespace-nowrap">
      <span className="angka text-redup">{mentah}</span>
      <span className="mx-1.5 text-redup" aria-hidden="true">
        →
      </span>
      <span className="font-medium">{kategori}</span>
    </td>
  );
}

function TabelContoh({ contoh }) {
  return (
    <section aria-labelledby="judul-contoh" className="mt-16">
      <h2 id="judul-contoh" className="text-[1.6rem] leading-tight font-semibold tracking-tight">
        Sepuluh baris pertama data latih
      </h2>
      <p className="mt-2 max-w-[64ch] leading-relaxed text-redup">
        Setiap baris adalah satu pemain di satu pertandingan. Kiri tanda panah: angka mentah. Kanan: kategori yang dilihat ID3.
      </p>
      <div className="relative mt-6 overflow-x-auto rounded-xl border border-garis bg-panel">
        <table className="w-full min-w-[60rem] text-sm">
          <caption className="sr-only">Sepuluh baris pertama data latih: nilai mentah dan kategorinya</caption>
          <thead>
            <tr className="border-b border-garis text-left text-redup">
              <th scope="col" className="px-3 py-3 font-normal">Pertandingan</th>
              <th scope="col" className="px-3 py-3 font-normal">Pemain</th>
              <th scope="col" className="px-3 py-3 font-normal">Skor</th>
              <th scope="col" className="px-3 py-3 font-normal">Selisih rating</th>
              <th scope="col" className="px-3 py-3 font-normal">Penguasaan bola</th>
              <th scope="col" className="px-3 py-3 font-normal">Tepat sasaran</th>
              <th scope="col" className="px-3 py-3 font-normal">Mode</th>
              <th scope="col" className="px-3 py-3 font-normal">Hasil → label</th>
            </tr>
          </thead>
          <tbody>
            {contoh.map((b) => (
              <tr key={`${b.kode}-${b.idPemain}`} className="border-t border-garis first:border-t-0">
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <span className="angka">{b.kode}</span>
                  <span className="angka block text-[0.75rem] text-redup">{b.waktu.slice(0, 16)}</span>
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  {b.pemain}
                  <span className="block text-[0.75rem] text-redup">lawan {b.lawan}</span>
                </td>
                <td className="angka px-3 py-2.5">{b.skor}</td>
                <SelKategori mentah={tandaPlus(b.mentah.selisih_rating, 2)} kategori={b.fitur.keunggulan_rating} />
                <SelKategori mentah={`${b.mentah.penguasaan_bola}%`} kategori={b.fitur.penguasaan_bola} />
                <SelKategori mentah={`${b.mentah.tepat_sasaran} vs ${b.mentah.tepat_lawan}`} kategori={b.fitur.tepat_sasaran} />
                <td className="px-3 py-2.5 font-medium">{b.fitur.mode}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <span className="text-redup">{b.hasil}</span>
                  <span className="mx-1.5 text-redup" aria-hidden="true">
                    →
                  </span>
                  <span className={`font-semibold ${b.label === 'MENANG' ? 'text-bola-menang' : ''}`}>{b.label}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- D. distribusi
function Distribusi({ distribusi, bagian }) {
  // lebar batang relatif ke nilai fitur dengan baris terbanyak (hanya skala tampilan)
  const terbesar = Math.max(...URUTAN_FITUR.flatMap((f) => distribusi[f].map((v) => v.n)));
  return (
    <div className="space-y-6">
      {URUTAN_FITUR.map((f) => (
        <div key={f}>
          <p className="text-[0.95rem] font-medium">{FITUR_INFO[f].pertanyaan}</p>
          <ul className="mt-2 space-y-1.5">
            {urutkanNilai(f, distribusi[f], (x) => x.nilai).map((v) => (
              <li key={v.nilai} className="grid grid-cols-[5.5rem_minmax(0,1fr)_5.5rem] items-center gap-3 text-[0.82rem]">
                <span>{v.nilai}</span>
                <span className="flex h-3.5 overflow-hidden rounded-sm bg-jalur" aria-hidden="true">
                  <motion.span
                    key={`${bagian}-m`}
                    className="h-full bg-bola-menang"
                    initial={{ width: 0 }}
                    animate={{ width: `${(v.MENANG / terbesar) * 100}%` }}
                    transition={{ duration: 0.5, ease: EASE }}
                  />
                  <motion.span
                    key={`${bagian}-t`}
                    className="h-full bg-bola-tidak"
                    initial={{ width: 0 }}
                    animate={{ width: `${(v.TIDAK / terbesar) * 100}%` }}
                    transition={{ duration: 0.5, ease: EASE }}
                  />
                </span>
                <span className="angka text-right text-redup">
                  <span className="text-teks">{v.MENANG}</span>/{v.n}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function TabelDistribusi({ distribusi }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-redup">
          <th scope="col" className="py-1.5 pr-3 font-normal">Fitur</th>
          <th scope="col" className="py-1.5 pr-3 font-normal">Nilai</th>
          <th scope="col" className="py-1.5 pr-3 text-right font-normal">n</th>
          <th scope="col" className="py-1.5 pr-3 text-right font-normal">MENANG</th>
          <th scope="col" className="py-1.5 text-right font-normal">TIDAK</th>
        </tr>
      </thead>
      <tbody className="angka">
        {URUTAN_FITUR.flatMap((f) =>
          urutkanNilai(f, distribusi[f], (x) => x.nilai).map((v) => (
            <tr key={`${f}-${v.nilai}`} className="border-t border-garis">
              <td className="py-1.5 pr-3 font-sans">{FITUR_INFO[f].label}</td>
              <td className="py-1.5 pr-3 font-sans">{v.nilai}</td>
              <td className="py-1.5 pr-3 text-right">{v.n}</td>
              <td className="py-1.5 pr-3 text-right">{v.MENANG}</td>
              <td className="py-1.5 text-right">{v.TIDAK}</td>
            </tr>
          )),
        )}
      </tbody>
    </table>
  );
}

function KartuDistribusi({ data }) {
  const [bagian, setBagian] = useState('latih');
  return (
    <ChartCard
      className="lg:col-span-7"
      judul="Distribusi tiap fitur"
      namaFile={`distribusi-fitur-${bagian}`}
      keterangan={
        <>
          Hijau menang, abu tidak. Angka di kanan: berapa yang menang dari semua baris. Fitur yang warnanya paling terpisah adalah calon
          pertanyaan terbaik.
        </>
      }
      aksi={
        <Tabs.Root value={bagian} onValueChange={setBagian}>
          <Tabs.List aria-label="Bagian data" className="inline-flex h-8 rounded-md border border-garis p-0.5 text-[0.8rem]">
            {[
              ['latih', `Latih (${bulat(data.split.latih)})`],
              ['uji', `Uji (${bulat(data.split.uji)})`],
            ].map(([v, t]) => (
              <Tabs.Trigger key={v} value={v} className="rounded px-2.5 text-redup data-[state=active]:bg-teks/10 data-[state=active]:text-teks">
                {t}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
        </Tabs.Root>
      }
      tabel={<TabelDistribusi distribusi={data.distribusi[bagian]} />}
    >
      <Distribusi distribusi={data.distribusi[bagian]} bagian={bagian} />
    </ChartCard>
  );
}

// ---------------------------------------------------------------- E. garis waktu
const tanggal = (iso) =>
  new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

function GarisWaktu({ split }) {
  const total = split.latih + split.uji;
  return (
    <section aria-labelledby="judul-waktu" className="flex flex-col rounded-xl border border-garis bg-panel p-5 sm:p-6 lg:col-span-5">
      <h2 id="judul-waktu" className="text-[1.05rem] font-semibold">Belajar dari masa lalu, diuji di masa depan</h2>
      <p className="mt-1 text-sm leading-relaxed text-redup">
        Data dibagi menurut waktu, bukan diacak. ID3 belajar dari September–Oktober (data latih), lalu diuji menebak November (data
        uji). Seperti murid yang belajar dari soal lama, lalu ujian dengan soal baru.
      </p>
      <div className="mt-8 flex h-16 overflow-hidden rounded-lg text-sm" role="img" aria-label={`Latih ${split.latih} baris, uji ${split.uji} baris`}>
        <div style={{ width: `${(split.latih / total) * 100}%` }} className="flex flex-col justify-center bg-teks/12 px-4">
          <span className="font-medium">Latih</span>
          <span className="angka text-redup">{bulat(split.latih)} baris</span>
        </div>
        <div style={{ width: `${(split.uji / total) * 100}%` }} className="flex flex-col justify-center border-l-2 border-latar bg-lime/20 px-4 cetak:bg-isi/15">
          <span className="font-medium">Uji</span>
          <span className="angka text-redup">{bulat(split.uji)} baris</span>
        </div>
      </div>
      <div className="mt-2 flex text-[0.8rem] text-redup">
        <span style={{ width: `${(split.latih / total) * 100}%` }}>
          {tanggal(split.periodeLatih.awal)} – {tanggal(split.periodeLatih.akhir)}
        </span>
        <span className="pl-4">
          {tanggal(split.periodeUji.awal)} – {tanggal(split.periodeUji.akhir)}
        </span>
      </div>
      <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-garis pt-5 text-sm">
        <div>
          <dt className="text-redup">Menang di data latih</dt>
          <dd className="angka mt-0.5 text-[1.1rem]">
            {bulat(split.latihMenang)} <span className="text-redup">/ {bulat(split.latih)}</span>
          </dd>
        </div>
        <div>
          <dt className="text-redup">Menang di data uji</dt>
          <dd className="angka mt-0.5 text-[1.1rem]">
            {bulat(split.ujiMenang)} <span className="text-redup">/ {bulat(split.uji)}</span>
          </dd>
        </div>
      </dl>
    </section>
  );
}

export default function KasusData() {
  const halaman = cariHalaman(PATH);
  const query = useData();
  return (
    <>
      <KepalaHalaman halaman={halaman} pengantar={PENGANTAR[PATH]} />
      <CaraMembaca path={PATH} className="mt-8" />
      <Muat query={query} kerangka={<KerangkaIsi path={PATH} />}>
        {(data) => (
          <>
            <AlurData data={data} />
            <Pengubah data={data} />
            <TabelContoh contoh={data.contoh} />
            <div className="mt-16 grid gap-4 lg:grid-cols-12 lg:items-start">
              <KartuDistribusi data={data} />
              <GarisWaktu split={data.split} />
            </div>
          </>
        )}
      </Muat>
      <LanjutLangkah path={PATH} />
    </>
  );
}

