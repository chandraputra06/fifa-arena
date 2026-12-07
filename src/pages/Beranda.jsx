// 01 Beranda: kuis "satu pertanyaan untuk menebak pemenang", lalu jawaban ID3 dibuka dengan batang gain.
// Semua angka (gain, akurasi, jumlah data) dari GET /api/ringkasan.
import { useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Check, RotateCcw } from 'lucide-react';
import { useRingkasan } from '../api/hooks.js';
import { HALAMAN } from '../halaman.js';
import { pramuat } from '../muatHalaman.js';
import { FITUR_INFO, URUTAN_FITUR } from '../lib/fitur.js';
import { angka, bulat, persen } from '../lib/format.js';
import { Muat } from '../components/Status.jsx';
import { KepalaBeranda, KerangkaIsi } from '../components/KerangkaHalaman.jsx';
import { NumberTicker } from '../components/NumberTicker.jsx';
import { CaraMembaca } from '../components/CaraMembaca.jsx';
import { LanjutLangkah } from '../components/LanjutLangkah.jsx';
import { InfoRumus } from '../components/InfoRumus.jsx';
import { Istilah } from '../components/Glosarium.jsx';
import { gulirKeId } from '../hooks/useLenis.js';

const EASE = [0.22, 1, 0.36, 1];
const ribuan = (v) => bulat(Math.round(v));

// ---------------------------------------------------------------- kuis
function PilihanKuis({ atribut, terpilih, terkunci, onPilih }) {
  const info = FITUR_INFO[atribut];
  return (
    <button
      type="button"
      onClick={() => onPilih(atribut)}
      aria-pressed={terpilih}
      disabled={terkunci && !terpilih}
      className={`group flex h-full flex-col items-start rounded-xl border p-5 text-left transition-[border-color,background-color,opacity] duration-200 ${
        terpilih
          ? 'border-transparent bg-teks/[0.06] ring-2 ring-teks'
          : terkunci
            ? 'border-garis opacity-45'
            : 'border-garis hover:border-teks/40 hover:bg-teks/[0.03]'
      }`}
    >
      <span className="text-[1.3rem] leading-snug font-semibold text-balance">{info.pertanyaan}</span>
      <span className="mt-2 text-sm leading-relaxed text-redup">{info.jawaban}</span>
      <span className={`mt-auto inline-flex items-center gap-1.5 pt-5 text-sm ${terpilih ? 'text-teks' : 'text-redup group-hover:text-teks'}`}>
        {terpilih ? <Check className="size-4" aria-hidden="true" /> : null}
        {terpilih ? 'Pilihanmu' : terkunci ? '' : 'Pilih pertanyaan ini'}
      </span>
    </button>
  );
}

function BatangGain({ g, maks, pemenang, pilihanmu, ke }) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[17rem_minmax(0,1fr)_5.5rem]">
      <span className="min-w-0 text-[0.98rem]">
        <span className={pemenang ? 'font-semibold' : ''}>{g.pertanyaan}</span>
        {pilihanmu && <span className="ml-2 rounded border border-garis px-1.5 py-0.5 text-[0.72rem] text-redup">pilihanmu</span>}
      </span>
      <span className="angka text-right text-[1.05rem] sm:order-3">{angka(g.gain, 4)}</span>
      <span className="col-span-2 h-3 overflow-hidden rounded-full bg-jalur sm:order-2 sm:col-span-1" aria-hidden="true">
        <motion.span
          className={`block h-full origin-left rounded-full ${pemenang ? 'bg-lime cetak:bg-isi' : 'bg-teks/35'}`}
          style={{ width: `${Math.max(0.6, (g.gain / maks) * 100)}%` }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.8, delay: 0.15 + ke * 0.16, ease: EASE }}
        />
      </span>
    </li>
  );
}

function Jawaban({ jawaban, nLatih, pilihan, onUlang }) {
  const gain = jawaban.gain;
  const pemenang = gain[0].atribut;
  const peringkat = gain.findIndex((g) => g.atribut === pilihan) + 1;
  const benar = pilihan === pemenang;
  return (
    <motion.section
      id="jawaban-id3"
      aria-labelledby="judul-jawaban"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="mt-10 scroll-mt-24"
    >
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h2 id="judul-jawaban" className="text-[1.6rem] leading-tight font-semibold" aria-live="polite">
          {benar ? 'Tebakanmu sama dengan pilihan ID3.' : `ID3 memilih pertanyaan lain. Pilihanmu di urutan ${peringkat} dari ${gain.length}.`}
        </h2>
        <button
          type="button"
          onClick={onUlang}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-garis px-3 text-sm text-redup hover:border-teks/30 hover:text-teks"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" /> Tebak ulang
        </button>
      </div>
      <p className="mt-3 max-w-[64ch] leading-relaxed text-redup">
        ID3 menilai setiap pertanyaan dengan <Istilah id="gain">information gain</Istilah> (berapa banyak kebingungan yang hilang
        setelah pertanyaan dijawab). Nilainya dihitung dari {bulat(nLatih)} baris latih.
        <InfoRumus
          label="Information gain"
          rumus={'Gain(S, A) = H(S) − Σ (|Sᵥ| / |S|)·H(Sᵥ)\nH(S) = −Σ pᵢ·log₂(pᵢ)'}
          arti={`Entropy (tingkat kebingungan) awal data latih H(S) = ${angka(jawaban.entropyAkar, 4)}. Pertanyaan dengan gain terbesar menjadi pertanyaan pertama.`}
        />
      </p>

      <ol className="mt-7 space-y-5" aria-label="Gain keempat pertanyaan, dari terbesar">
        {gain.map((g, i) => (
          <BatangGain key={g.atribut} g={g} maks={gain[0].gain} pemenang={i === 0} pilihanmu={g.atribut === pilihan} ke={i} />
        ))}
      </ol>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 + gain.length * 0.16 + 0.3, ease: EASE }}
        className="mt-10 rounded-xl border border-lime bg-pitch p-6 text-offwhite sm:p-8 cetak:border-isi"
      >
        <p className="text-sm text-sage">Aturan intinya, dalam satu kalimat</p>
        <p className="mt-2 max-w-[28ch] text-[1.7rem] leading-tight font-semibold text-balance sm:text-[2.1rem]">{jawaban.teks}</p>
        <p className="mt-4 max-w-[60ch] leading-relaxed text-offwhite/80">
          Pohon ID3 dengan {jawaban.jumlahAturan} aturan menebak benar{' '}
          <span className="angka text-lime">{persen(jawaban.akurasiUji)}</span> pertandingan November yang belum pernah dilihatnya.
        </p>
        <p className="mt-4 max-w-[60ch] border-t border-offwhite/15 pt-4 text-sm leading-relaxed text-offwhite/70">
          Pertanyaan &ldquo;skuadmu lebih mahal?&rdquo; hanya punya gain <span className="angka text-offwhite">{angka(jawaban.gainRating, 4)}</span>.
          Rating skuad hampir tidak membantu menebak pemenang. Jadi, di data ini FIFA Arena tidak pay-to-win (menang karena membayar).
        </p>
      </motion.div>
    </motion.section>
  );
}

function Kuis({ jawaban, nLatih }) {
  const [pilihan, setPilihan] = useState(null);
  const pilih = (a) => {
    if (pilihan) return;
    setPilihan(a);
    gulirKeId('jawaban-id3');
  };
  return (
    <section aria-label="Kuis tebak pertanyaan terbaik" data-tur="kuis" className="mt-10">
      <div role="group" aria-label="Empat pertanyaan" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {URUTAN_FITUR.map((a) => (
          <PilihanKuis key={a} atribut={a} terpilih={pilihan === a} terkunci={pilihan !== null} onPilih={pilih} />
        ))}
      </div>
      <AnimatePresence mode="wait">
        {pilihan && <Jawaban key="jawaban" jawaban={jawaban} nLatih={nLatih} pilihan={pilihan} onUlang={() => setPilihan(null)} />}
      </AnimatePresence>
    </section>
  );
}

// ---------------------------------------------------------------- data & peta
function UkuranData({ kpi }) {
  const isi = [
    [kpi.match, 'pertandingan', 'September–November 2026'],
    [kpi.baris, 'baris', 'satu baris per pemain per pertandingan'],
    [kpi.latih, 'baris latih', 'September–Oktober, tempat ID3 belajar'],
    [kpi.uji, 'baris uji', 'November, untuk menilai tebakannya'],
  ];
  return (
    <section aria-label="Ukuran data" className="mt-16">
      <dl className="grid grid-cols-2 gap-y-6 border-y border-garis py-6 lg:grid-cols-4 lg:divide-x lg:divide-garis">
        {isi.map(([nilai, label, ket], i) => (
          <div key={label} className="pr-4 lg:px-6 lg:first:pl-0">
            <dt className="sr-only">{label}</dt>
            <dd>
              <NumberTicker nilai={nilai} format={ribuan} tunda={i * 0.08} className="angka block text-[2rem] leading-tight font-medium" />
              <span className="mt-1 block text-[0.95rem]">{label}</span>
              <span className="mt-0.5 block text-sm text-redup">{ket}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function PetaPerjalanan() {
  return (
    <section aria-labelledby="judul-peta" className="mt-16">
      <h2 id="judul-peta" className="text-xl font-semibold tracking-tight">Perjalanan belajar ID3</h2>
      <p className="mt-1 max-w-[62ch] text-redup">Dari pertanyaan ini sampai evaluasi, dalam tujuh langkah. Kamu sedang di langkah 01.</p>
      <ol className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-7 lg:gap-0">
        {HALAMAN.map((h, i) => {
          const sekarang = i === 0;
          return (
            <li key={h.path} className="lg:border-l lg:border-garis lg:first:border-l-0">
              <Link
                to={h.path}
                onMouseEnter={() => pramuat(h.path)}
                onFocus={() => pramuat(h.path)}
                aria-current={sekarang ? 'step' : undefined}
                className="group flex h-full flex-col rounded-lg border border-garis px-4 py-4 transition-colors hover:bg-teks/[0.04] lg:rounded-none lg:border-0 lg:px-4"
              >
                <span className={`h-1 w-8 rounded-full ${sekarang ? 'bg-lime cetak:bg-isi' : 'bg-teks/15'}`} aria-hidden="true" />
                <span className="angka mt-3 text-sm text-aksen">{h.nomor}</span>
                <span className="mt-1 leading-snug font-medium">{h.nama}</span>
                <span className="mt-1 text-[0.82rem] leading-snug text-redup">{h.siap ? h.ringkas : 'sedang disiapkan'}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function Beranda() {
  const query = useRingkasan();
  return (
    <>
      <KepalaBeranda />
      <Muat query={query} kerangka={<KerangkaIsi path="/" />}>
        {(data) => (
          <>
            <Kuis jawaban={data.jawaban} nLatih={data.kpi.latih} />
            <UkuranData kpi={data.kpi} />
            <PetaPerjalanan />
          </>
        )}
      </Muat>
      <CaraMembaca path="/" className="mt-12" />
      <LanjutLangkah path="/" />
    </>
  );
}
