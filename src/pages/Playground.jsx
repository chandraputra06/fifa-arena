// 04 Playground ID3: tabel 12 baris contoh mini yang bisa diubah (dropdown per sel, tambah/hapus baris 2–40),
// preset P1 "Dunia pay-to-win" (kasus dari API), "Semua seri" dan "Reset ke contoh" (preset dari GET /api/id3/mini),
// pengaturan maks kedalaman dan min sampel. Setiap perubahan (debounce) → POST /api/id3/latih → gain + pohon baru.
// Web hanya menyunting data masukan; seluruh perhitungan dilakukan server.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ToggleGroup } from 'radix-ui';
import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useLatihId3, useMini } from '../api/hooks.js';
import { cariHalaman } from '../halaman.js';
import { useKasusAktif } from '../hooks/useKasusAktif.js';
import { useTertunda } from '../hooks/useTertunda.js';
import { FITUR_INFO, URUTAN_FITUR } from '../lib/fitur.js';
import { angka } from '../lib/format.js';
import { Muat } from '../components/Status.jsx';
import { KepalaHalaman, PENGANTAR } from '../components/Kerangka.jsx';
import { KerangkaIsi } from '../components/KerangkaHalaman.jsx';
import { CaraMembaca } from '../components/CaraMembaca.jsx';
import { KartuKasus } from '../components/KartuKasus.jsx';
import { PanelLangkah } from '../components/PanelLangkah.jsx';
import { LanjutLangkah } from '../components/LanjutLangkah.jsx';
import { PohonId3 } from '../components/PohonId3.jsx';
import { NilaiEntropy } from '../components/NilaiEntropy.jsx';
import { Distribusi, InfoSimpul } from '../components/RincianSimpul.jsx';
import { Istilah } from '../components/Glosarium.jsx';

const PATH = '/playground';
const EASE = [0.22, 1, 0.36, 1];
const BATAS_BARIS = [2, 40];
const BATAS_MIN = [1, 20];
const KOLOM = [...URUTAN_FITUR, 'label'];
const PILIHAN_LABEL = ['MENANG', 'TIDAK'];

// kunci: identitas baris untuk React/animasi. asal: nomor baris contoh yang menjadi asalnya (null = baris tambahan),
// dipakai untuk menandai sel yang berbeda dari contoh walaupun ada baris yang dihapus.
let urut = 0;
const beriKunci = (baris, asal = true) =>
  baris.map((b, i) => ({ ...Object.fromEntries(KOLOM.map((k) => [k, b[k]])), kunci: ++urut, asal: asal ? i : null }));
const tanpaKunci = (baris) => baris.map(({ kunci, asal, ...b }) => b);

// ---------------------------------------------------------------- tabel yang bisa diubah
function Sel({ nilai, pilihan, onUbah, label, berubah }) {
  return (
    <td className="px-1 py-1">
      <span className="relative block">
        <select
          value={nilai}
          onChange={(e) => onUbah(e.target.value)}
          aria-label={label}
          className={`h-8 w-full min-w-[5.6rem] appearance-none rounded-md border bg-latar px-1.5 pr-3 text-[0.78rem] transition-colors hover:border-teks/40 ${
            berubah ? 'border-teks/60 bg-teks/[0.06] font-medium' : 'border-garis'
          } ${nilai === 'MENANG' ? 'text-bola-menang' : ''}`}
        >
          {pilihan.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        {berubah && <span className="absolute top-1 right-1 size-1.5 rounded-full bg-teks" aria-hidden="true" />}
      </span>
    </td>
  );
}

function TabelData({ baris, asal, onUbahSel, onHapus, onTambah }) {
  return (
    <div>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm">
          <caption className="sr-only">Data latih playground. Setiap sel bisa diubah.</caption>
          <thead>
            <tr className="text-left text-[0.78rem] text-redup">
              <th scope="col" className="w-6 px-1 py-2 font-normal">#</th>
              {URUTAN_FITUR.map((f) => (
                <th key={f} scope="col" className="px-1 py-2 font-normal">
                  {FITUR_INFO[f].label}
                </th>
              ))}
              <th scope="col" className="px-1 py-2 font-normal">Label</th>
              <th scope="col" className="w-9 px-1 py-2 font-normal">
                <span className="sr-only">Hapus</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {baris.map((b, i) => (
                <motion.tr
                  key={b.kunci}
                  layout="position"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: EASE }}
                  className="border-t border-garis"
                >
                  <td className="angka px-1 py-1 text-redup">{i + 1}</td>
                  {KOLOM.map((k) => (
                    <Sel
                      key={k}
                      nilai={b[k]}
                      pilihan={k === 'label' ? PILIHAN_LABEL : FITUR_INFO[k].urutan}
                      onUbah={(v) => onUbahSel(i, k, v)}
                      label={`Baris ${i + 1}, ${k === 'label' ? 'label' : FITUR_INFO[k].label}`}
                      berubah={b.asal === null || !asal[b.asal] ? true : asal[b.asal][k] !== b[k]}
                    />
                  ))}
                  <td className="px-1 py-1">
                    <button
                      type="button"
                      onClick={() => onHapus(i)}
                      disabled={baris.length <= BATAS_BARIS[0]}
                      aria-label={`Hapus baris ${i + 1}`}
                      className="inline-flex size-8 items-center justify-center rounded-md text-redup hover:bg-teks/5 hover:text-teks disabled:opacity-30"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onTambah}
          disabled={baris.length >= BATAS_BARIS[1]}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-dashed border-garis px-3 text-sm hover:border-teks/40 hover:bg-teks/[0.03] disabled:opacity-40"
        >
          <Plus className="size-4" aria-hidden="true" /> Tambah baris
        </button>
        <p className="text-[0.8rem] text-redup">
          <span className="angka text-teks">{baris.length}</span> dari maksimal {BATAS_BARIS[1]} baris. Baris baru menyalin baris terakhir. Titik kecil
          menandai sel yang berbeda dari contoh.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pengaturan
function Pengaturan({ maks, setMaks, min, setMin }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-redup" id="label-maks">
          Maks kedalaman
        </span>
        <ToggleGroup.Root
          type="single"
          value={String(maks)}
          onValueChange={(v) => v && setMaks(Number(v))}
          aria-labelledby="label-maks"
          className="inline-flex h-9 rounded-md border border-garis p-0.5"
        >
          {[1, 2, 3, 4].map((v) => (
            <ToggleGroup.Item key={v} value={String(v)} className="angka w-8 rounded text-[0.85rem] text-redup data-[state=on]:bg-teks data-[state=on]:text-latar">
              {v}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm text-redup">Min sampel per simpul</span>
        <div className="inline-flex h-9 items-center rounded-md border border-garis">
          <button
            type="button"
            onClick={() => setMin(Math.max(BATAS_MIN[0], min - 1))}
            disabled={min <= BATAS_MIN[0]}
            aria-label="Kurangi min sampel"
            className="inline-flex h-full w-8 items-center justify-center text-redup hover:text-teks disabled:opacity-30"
          >
            <Minus className="size-3.5" aria-hidden="true" />
          </button>
          <span className="angka w-7 text-center" aria-live="polite" aria-label={`Min sampel ${min}`}>
            {min}
          </span>
          <button
            type="button"
            onClick={() => setMin(Math.min(BATAS_MIN[1], min + 1))}
            disabled={min >= BATAS_MIN[1]}
            aria-label="Tambah min sampel"
            className="inline-flex h-full w-8 items-center justify-center text-redup hover:text-teks disabled:opacity-30"
          >
            <Plus className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- hasil
function BarGain({ hasil }) {
  const urutGain = [...hasil.gainAkar].sort((a, b) => b.gain - a.gain);
  const maks = Math.max(urutGain[0]?.gain ?? 0, 1e-9);
  return (
    <ol className="space-y-3" aria-label="Gain keempat pertanyaan, dari terbesar">
      {urutGain.map((g) => {
        const akar = g.atribut === hasil.akar;
        return (
          <motion.li key={g.atribut} layout transition={{ type: 'spring', stiffness: 320, damping: 32 }}>
            <p className="flex items-baseline justify-between gap-3 text-sm">
              <span className={akar ? 'font-semibold' : 'text-redup'}>
                {FITUR_INFO[g.atribut].pertanyaan}
                {akar && <span className="ml-2 rounded bg-lime px-1.5 py-0.5 text-[0.7rem] font-semibold text-pitch cetak:bg-isi cetak:text-offwhite">akar</span>}
              </span>
              <span className="angka">{angka(g.gain, 4)}</span>
            </p>
            <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-jalur" aria-hidden="true">
              <motion.span
                className={`block h-full rounded-full ${akar ? 'bg-lime cetak:bg-isi' : 'bg-teks/35'}`}
                initial={false}
                animate={{ width: `${hasil.akar ? Math.max(0.8, (g.gain / maks) * 100) : 0}%` }}
                transition={{ duration: 0.5, ease: EASE }}
              />
            </span>
          </motion.li>
        );
      })}
    </ol>
  );
}

function Hasil({ hasil, memuat, catatan }) {
  return (
    <section
      id="hasil-playground"
      aria-labelledby="judul-hasil"
      aria-busy={memuat}
      className={`scroll-mt-24 rounded-xl border border-garis bg-panel p-5 transition-opacity sm:p-6 xl:sticky xl:top-20 ${memuat ? 'opacity-70' : ''}`}
    >
      <h2 id="judul-hasil" className="text-sm text-redup">
        Pertanyaan pertama yang dipilih ID3
      </h2>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={hasil.akar ?? 'tidak-ada'}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="mt-1 text-[1.5rem] leading-tight font-semibold text-balance"
          aria-live="polite"
        >
          {hasil.akar ? FITUR_INFO[hasil.akar].pertanyaan : 'Tidak ada. Datanya sudah murni.'}
        </motion.p>
      </AnimatePresence>

      <div className="mt-5 border-t border-garis pt-4">
        <p className="mb-2 flex items-center justify-between text-sm">
          <span className="text-redup">
            Semua baris (<Istilah id="entropy">entropy</Istilah> awal)
          </span>
          <NilaiEntropy n={hasil.n} H={hasil.entropy} />
        </p>
        <Distribusi distribusi={hasil.distribusi} n={hasil.n} />
      </div>

      <div className="mt-5 border-t border-garis pt-4">
        <p className="mb-3 text-sm text-redup">
          <Istilah id="gain">Gain</Istilah> tiap pertanyaan di akar
        </p>
        <BarGain hasil={hasil} />
      </div>

      {catatan && (
        <motion.p
          key={catatan}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-5 rounded-lg bg-pitch p-4 text-sm leading-relaxed text-offwhite cetak:border cetak:border-garis cetak:bg-panel cetak:text-teks"
        >
          {catatan}
        </motion.p>
      )}
    </section>
  );
}

function PohonHasil({ hasil }) {
  const [terpilih, setTerpilih] = useState(null);
  const peta = useMemo(() => {
    const m = new Map();
    (function jalan(s) {
      m.set(s.id, s);
      if (s.jenis === 'cabang') s.cabang.forEach((c) => jalan(c.simpul));
    })(hasil.pohon);
    return m;
  }, [hasil.pohon]);
  const simpul = terpilih && peta.get(terpilih);
  return (
    <section aria-labelledby="judul-pohon-playground" className="rounded-xl border border-garis bg-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="judul-pohon-playground" className="text-[1.05rem] font-semibold">
          Pohon dari datamu
        </h2>
        <p className="angka text-sm text-redup">
          {hasil.statistik.simpul} simpul, {hasil.statistik.daun} daun, kedalaman {hasil.statistik.kedalaman}
        </p>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <PohonId3 pohon={hasil.pohon} terpilih={simpul ? terpilih : null} onPilih={(id) => setTerpilih(id === terpilih ? null : id)} tinggi={420} />
        <div className="min-w-0 border-t border-garis pt-4 lg:max-h-[420px] lg:overflow-y-auto lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
          {simpul ? (
            <InfoSimpul simpul={simpul} />
          ) : (
            <div>
              <p className="text-sm text-redup">Aturan dari pohon ini</p>
              <ul className="mt-2 space-y-2.5">
                {hasil.aturan.map((a) => (
                  <li key={a.id} className="border-t border-garis pt-2.5 text-sm leading-relaxed first:border-t-0 first:pt-0">
                    {a.kalimat}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[0.8rem] text-redup">Klik simpul untuk melihat tabel gain lengkapnya.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- halaman
function IsiPlayground({ mini }) {
  const contoh = mini.preset.contoh.baris;
  const [baris, setBarisMentah] = useState(() => beriKunci(contoh));
  const [maks, setMaksMentah] = useState(mini.opsi.maksKedalaman);
  const [min, setMinMentah] = useState(mini.opsi.minSampel);
  const [catatan, setCatatan] = useState(null);

  const kasus = useKasusAktif(PATH, {
    isi: (k) => {
      setBarisMentah(beriKunci(k.terapkan.baris));
      setMaksMentah(k.terapkan.maksKedalaman);
      setMinMentah(k.terapkan.minSampel);
      setCatatan(k.pesan ?? null);
    },
    target: () => 'hasil-playground',
  });

  const ubahManual = (fn) => {
    kasus.tandaiKustom();
    setCatatan(null);
    fn();
  };
  const setMaks = (v) => ubahManual(() => setMaksMentah(v));
  const setMin = (v) => ubahManual(() => setMinMentah(v));
  const terapkanPreset = (p) => {
    kasus.tandaiKustom();
    setBarisMentah(beriKunci(p.baris));
    setMaksMentah(mini.opsi.maksKedalaman);
    setMinMentah(mini.opsi.minSampel);
    setCatatan(p.perhatikan ?? null);
    toast.success(`Preset "${p.judul}" diterapkan`);
  };

  const body = useMemo(() => ({ baris: tanpaKunci(baris), maksKedalaman: maks, minSampel: min }), [baris, maks, min]);
  const bodyTertunda = useTertunda(body, 280);
  const query = useLatihId3(bodyTertunda);

  // Galat validasi dari server → toast (sekali per galat); hasil terakhir yang sah tetap tampil.
  const galatTerakhir = useRef(null);
  useEffect(() => {
    if (query.isError && query.error !== galatTerakhir.current) {
      galatTerakhir.current = query.error;
      toast.error('Data belum bisa dilatih', { description: query.error.message });
    }
  }, [query.isError, query.error]);

  const kasusP1 = kasus.halaman?.kasus.find((k) => k.id === 'P1');
  const memuat = query.isFetching || body !== bodyTertunda;

  return (
    <>
      <KartuKasus path={PATH} aktif={kasus.aktif} kustom={kasus.kustom} onTerapkan={kasus.terapkan} className="mt-3" />
      <section data-tur="tabel-playground" aria-labelledby="judul-data" className="mt-10 grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-start">
        <div className="min-w-0 rounded-xl border border-garis bg-panel p-5 sm:p-6 xl:col-span-8">
          <h2 id="judul-data" className="text-[1.05rem] font-semibold">
            Data latihmu
          </h2>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Preset">
            {kasusP1 && (
              <button
                type="button"
                onClick={() => kasus.terapkan(kasusP1)}
                aria-pressed={kasus.aktif?.id === 'P1'}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-garis px-3 text-sm hover:border-teks/40 aria-pressed:border-teks aria-pressed:bg-teks/[0.06]"
              >
                <span className="angka text-[0.75rem] text-redup">P1</span> {kasusP1.judul}
              </button>
            )}
            <button
              type="button"
              onClick={() => terapkanPreset(mini.preset.semuaSeri)}
              className="inline-flex h-9 items-center rounded-md border border-garis px-3 text-sm hover:border-teks/40"
            >
              {mini.preset.semuaSeri.judul}
            </button>
            <button
              type="button"
              onClick={() => {
                terapkanPreset(mini.preset.contoh);
                setCatatan(null);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-garis px-3 text-sm hover:border-teks/40"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" /> {mini.preset.contoh.judul}
            </button>
          </div>
          <div className="mt-4 border-t border-garis pt-4">
            <Pengaturan maks={maks} setMaks={setMaks} min={min} setMin={setMin} />
          </div>
          <div className="mt-4">
            <TabelData
              baris={baris}
              asal={contoh}
              onUbahSel={(i, k, v) => ubahManual(() => setBarisMentah((lama) => lama.map((b, j) => (j === i ? { ...b, [k]: v } : b))))}
              onHapus={(i) => ubahManual(() => setBarisMentah((lama) => lama.filter((_, j) => j !== i)))}
              onTambah={() => ubahManual(() => setBarisMentah((lama) => [...lama, ...beriKunci([lama.at(-1)], false)]))}
            />
          </div>
        </div>
        <div className="min-w-0 xl:col-span-4">
          {query.data ? <Hasil hasil={query.data} memuat={memuat} catatan={catatan} /> : <div className="h-[520px] animate-pulse rounded-xl bg-panel" />}
        </div>
      </section>
      {query.data && (
        <>
          <div className="mt-4">
            <PohonHasil hasil={query.data} />
          </div>
          <PanelLangkah metode="id3" data={query.data.langkahHitung} memuat={memuat} className="mt-4" />
        </>
      )}
    </>
  );
}

export default function Playground() {
  const halaman = cariHalaman(PATH);
  const query = useMini();
  return (
    <>
      <KepalaHalaman halaman={halaman} pengantar={PENGANTAR[PATH]} />
      <CaraMembaca path={PATH} className="mt-8" />
      <Muat query={query} kerangka={<KerangkaIsi path={PATH} />}>
        {(mini) => <IsiPlayground mini={mini} />}
      </Muat>
      <LanjutLangkah path={PATH} />
    </>
  );
}
