// 05 Pohon dari Data Asli: pohon dari seluruh data latih tumbuh bertahap (GET /api/id3/bertahap).
// Putar / Langkah / Ulang / Lompat ke akhir, pengatur kecepatan 0,5×/1×/2×, panel samping per langkah
// (distribusi, entropy, tabel gain lengkap, alasan memilih atau berhenti), toggle kedalaman 1 / 2 / penuh,
// dan pembanding kedalaman (GET /api/id3/kedalaman, GET /api/id3 → pembanding).
// Status tiap simpul hanya dibaca ulang dari daftar langkah server; web tidak menghitung apa pun.
import { useEffect, useMemo, useState } from 'react';
import { Slider, ToggleGroup } from 'radix-ui';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronsRight, Pause, Play, RotateCcw, SkipForward, X } from 'lucide-react';
import { useBertahap, useId3, useKedalaman } from '../api/hooks.js';
import { cariHalaman } from '../halaman.js';
import { useKasusAktif } from '../hooks/useKasusAktif.js';
import { useUi } from '../store/ui.js';
import { FITUR_INFO, urutkanNilai } from '../lib/fitur.js';
import { angka, bulat, persen } from '../lib/format.js';
import { Muat, Skeleton } from '../components/Status.jsx';
import { KepalaHalaman, PENGANTAR } from '../components/Kerangka.jsx';
import { KerangkaIsi } from '../components/KerangkaHalaman.jsx';
import { CaraMembaca } from '../components/CaraMembaca.jsx';
import { KartuKasus } from '../components/KartuKasus.jsx';
import { PanelLangkah } from '../components/PanelLangkah.jsx';
import { LanjutLangkah } from '../components/LanjutLangkah.jsx';
import { PohonId3 } from '../components/PohonId3.jsx';
import { NilaiEntropy } from '../components/NilaiEntropy.jsx';
import { AlasanDaun, Distribusi, InfoSimpul, TabelGain, namaSimpul, paramSimpul } from '../components/RincianSimpul.jsx';
import { Istilah } from '../components/Glosarium.jsx';

const PATH = '/pohon';
const EASE = [0.22, 1, 0.36, 1];
const JEDA_DASAR = 1300; // ms per langkah pada kecepatan 1×
const KECEPATAN = [
  ['0.5', '0,5×'],
  ['1', '1×'],
  ['2', '2×'],
];
const PILIHAN = [
  ['kedalaman1', 'Kedalaman 1'],
  ['kedalaman2', 'Kedalaman 2'],
  ['penuh', 'Penuh'],
];
const JUDUL_JENIS = { periksa: 'Periksa simpul', gain: 'Hitung gain', pilih: 'Pilih pertanyaan', cabang: 'Buat cabang', daun: 'Jadikan daun' };

// Status simpul setelah `ke` langkah pertama (dibaca dari jenis langkah server).
function statusSetelah(langkah, ke) {
  const status = {};
  for (const l of langkah.slice(0, ke)) {
    if (l.jenis === 'periksa') status[l.simpul] = 'diperiksa';
    else if (l.jenis === 'pilih') status[l.simpul] = 'dipilih';
    else if (l.jenis === 'daun') status[l.simpul] = 'daun';
    else if (l.jenis === 'cabang') for (const c of l.cabang) status[c.simpul] = 'menunggu';
  }
  return status;
}

function petaSimpul(pohon) {
  const peta = new Map();
  (function jalan(s) {
    peta.set(s.id, s);
    if (s.jenis === 'cabang') s.cabang.forEach((c) => jalan(c.simpul));
  })(pohon);
  return peta;
}

// ---------------------------------------------------------------- panel samping per langkah
function IsiLangkahPohon({ langkah, simpul }) {
  switch (langkah.jenis) {
    case 'periksa':
      return (
        <div className="space-y-4">
          <p className="leading-relaxed">
            Ada <span className="angka">{bulat(langkah.n)}</span> baris yang sampai di simpul ini. Seberapa tercampur hasilnya?
          </p>
          <Distribusi distribusi={langkah.distribusi} n={langkah.n} />
          <p className="text-sm">
            <Istilah id="entropy">Entropy</Istilah> <NilaiEntropy n={langkah.n} H={langkah.entropy} className="ml-1" />
          </p>
        </div>
      );
    case 'gain':
      return (
        <div className="space-y-3">
          <p className="leading-relaxed">
            ID3 mencoba setiap pertanyaan yang belum dipakai di jalur ini, lalu menghitung <Istilah id="gain">gain</Istilah>-nya
            (kebingungan yang hilang). Buka satu baris untuk melihat rinciannya.
          </p>
          <TabelGain daftar={langkah.daftarGain} />
        </div>
      );
    case 'pilih':
      return (
        <div className="space-y-3">
          <p className="leading-relaxed">
            Dipilih: <span className="font-semibold">{FITUR_INFO[langkah.atribut]?.pertanyaan}</span>, karena {langkah.alasan} (
            <span className="angka">{angka(langkah.gain, 4)}</span>).
          </p>
          {simpul?.rincianGain && <TabelGain daftar={simpul.rincianGain} pemenang={langkah.atribut} hInduk={simpul.entropy} />}
        </div>
      );
    case 'cabang':
      return (
        <div className="space-y-3">
          <p className="leading-relaxed">
            Setiap jawaban menjadi satu <Istilah id="cabang">cabang</Istilah> (jalur ke bawah). Baris dibagi menurut jawabannya:
          </p>
          <ul className="space-y-1.5">
            {urutkanNilai(langkah.atribut, langkah.cabang, (c) => c.nilai).map((c) => (
              <li key={c.nilai} className="flex justify-between border-t border-garis pt-1.5 text-sm first:border-t-0 first:pt-0">
                <span>{c.nilai}</span>
                <span className="angka text-redup">{bulat(c.n)} baris</span>
              </li>
            ))}
          </ul>
        </div>
      );
    case 'daun':
      return simpul ? <AlasanDaun simpul={simpul} /> : null;
    default:
      return null;
  }
}

function PanelSamping({ langkah, ke, total, simpulLangkah, simpulKlik, onTutupKlik }) {
  if (simpulKlik) {
    return (
      <div>
        <div className="mb-4 flex items-center justify-between gap-2">
          <p className="text-sm text-redup">Simpul yang kamu klik</p>
          <button type="button" onClick={onTutupKlik} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-redup hover:bg-teks/5 hover:text-teks">
            <X className="size-3.5" aria-hidden="true" /> Kembali ke langkah
          </button>
        </div>
        <InfoSimpul simpul={simpulKlik} />
      </div>
    );
  }
  return (
    <div>
      <p className="text-sm text-redup">
        Langkah <span className="angka text-teks">{ke}</span> dari <span className="angka">{total}</span>
      </p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={ke} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, ease: EASE }}>
          <h3 className="mt-1 text-[1.15rem] font-semibold">{JUDUL_JENIS[langkah.jenis]}</h3>
          <p className="mt-0.5 text-sm text-redup">{namaSimpul(simpulLangkah?.jalur)}</p>
          <div className="mt-4">
            <IsiLangkahPohon langkah={langkah} simpul={simpulLangkah} />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------- kontrol
function Tombol({ children, utama = false, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors disabled:opacity-40 ${
        utama ? 'bg-teks text-latar hover:bg-teks/85' : 'border border-garis hover:bg-teks/5'
      }`}
    >
      {children}
    </button>
  );
}

function Kontrol({ ke, total, main, onMain, onLangkah, onUlang, onAkhir, onGeser }) {
  const kecepatan = useUi((s) => s.kecepatanPohon);
  const setKecepatan = useUi((s) => s.setKecepatanPohon);
  const selesai = ke >= total;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="flex flex-wrap gap-2">
        <Tombol utama onClick={onMain} aria-pressed={main}>
          {main ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
          {main ? 'Jeda' : selesai ? 'Putar ulang' : 'Putar'}
        </Tombol>
        <Tombol onClick={onLangkah} disabled={selesai}>
          <SkipForward className="size-4" aria-hidden="true" /> Langkah
        </Tombol>
        <Tombol onClick={onUlang} disabled={ke <= 1 && !main}>
          <RotateCcw className="size-4" aria-hidden="true" /> Ulang
        </Tombol>
        <Tombol onClick={onAkhir} disabled={selesai}>
          <ChevronsRight className="size-4" aria-hidden="true" /> Lompat ke akhir
        </Tombol>
      </div>
      <Slider.Root
        value={[ke]}
        onValueChange={([v]) => onGeser(v)}
        min={1}
        max={total}
        step={1}
        className="relative flex h-9 min-w-[10rem] flex-1 touch-none items-center select-none"
      >
        <Slider.Track className="relative h-1.5 grow rounded-full bg-jalur">
          <Slider.Range className="absolute h-full rounded-full bg-lime cetak:bg-isi" />
        </Slider.Track>
        <Slider.Thumb aria-label="Posisi langkah" aria-valuetext={`Langkah ${ke} dari ${total}`} className="block size-4 rounded-full border-2 border-teks bg-latar shadow" />
      </Slider.Root>
      <div className="flex items-center gap-2">
        <span className="text-sm text-redup" id="label-kecepatan">
          Kecepatan
        </span>
        <ToggleGroup.Root
          type="single"
          value={String(kecepatan)}
          onValueChange={(v) => v && setKecepatan(Number(v))}
          aria-labelledby="label-kecepatan"
          className="inline-flex h-9 rounded-md border border-garis p-0.5"
        >
          {KECEPATAN.map(([v, t]) => (
            <ToggleGroup.Item
              key={v}
              value={v}
              className="angka rounded px-2.5 text-[0.8rem] text-redup data-[state=on]:bg-teks/10 data-[state=on]:text-teks"
            >
              {t}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pembanding kedalaman
function BadgeLevel2({ pembanding }) {
  const k1 = pembanding?.kedalaman1;
  if (!k1 || k1.daunLevel2BerubahKelas !== 0 || k1.prediksiUjiBerbeda !== 0) return null;
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-garis bg-teks/[0.05] px-3 py-1 text-[0.82rem]">
      <span className="size-1.5 rounded-full bg-teks" aria-hidden="true" />
      Level 2 tidak mengubah kelas, hanya keyakinan
    </span>
  );
}

function BandingKedalaman({ kurva, pilihan, onPilih, pembanding }) {
  const baris = [
    ['kedalaman1', 'Kedalaman 1', kurva.find((k) => k.maksKedalaman === 1)],
    ['kedalaman2', 'Kedalaman 2 (dipakai)', kurva.find((k) => k.maksKedalaman === 2)],
    ['penuh', 'Penuh (tanpa batas)', kurva.find((k) => k.maksKedalaman === null)],
  ];
  const k1 = pembanding?.kedalaman1;
  return (
    <section id="banding-kedalaman" aria-labelledby="judul-banding" className="scroll-mt-24 rounded-xl border border-garis bg-panel p-5 sm:p-6">
      <h2 id="judul-banding" className="text-[1.05rem] font-semibold">
        Seberapa dalam pohonnya perlu tumbuh?
      </h2>
      <p className="mt-1 max-w-[64ch] text-sm leading-relaxed text-redup">
        Pohon yang dipakai dibatasi: paling banyak bertanya 2 kali, dan setiap simpul minimal berisi 20 baris. Pembatasan sejak awal ini
        disebut <Istilah id="pre-pruning">pre-pruning</Istilah> (memangkas sebelum tumbuh). Klik baris tabel untuk menumbuhkan pohon itu.
      </p>
      <div className="relative mt-4 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-sm">
          <thead>
            <tr className="text-left text-redup">
              <th scope="col" className="py-2 pr-3 font-normal">Pohon</th>
              <th scope="col" className="py-2 pr-3 text-right font-normal">Simpul</th>
              <th scope="col" className="py-2 pr-3 text-right font-normal">Daun</th>
              <th scope="col" className="py-2 pr-3 text-right font-normal">Akurasi latih</th>
              <th scope="col" className="py-2 text-right font-normal">Akurasi uji</th>
            </tr>
          </thead>
          <tbody>
            {baris.map(([id, nama, k]) =>
              k ? (
                <tr
                  key={id}
                  onClick={() => onPilih(id)}
                  className={`cursor-pointer border-t border-garis transition-colors hover:bg-teks/[0.04] ${id === pilihan ? 'bg-teks/[0.06]' : ''}`}
                >
                  <th scope="row" className="py-2.5 pr-3 text-left font-normal">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPilih(id);
                      }}
                      aria-pressed={id === pilihan}
                      className={id === pilihan ? 'font-semibold' : ''}
                    >
                      {nama}
                    </button>
                  </th>
                  <td className="angka py-2.5 pr-3 text-right">{k.simpul}</td>
                  <td className="angka py-2.5 pr-3 text-right">{k.daun}</td>
                  <td className="angka py-2.5 pr-3 text-right">{persen(k.akurasiLatih)}</td>
                  <td className="angka py-2.5 text-right">{persen(k.akurasiUji)}</td>
                </tr>
              ) : null,
            )}
          </tbody>
        </table>
      </div>
      {k1 && (
        <div className="mt-5 flex flex-col gap-2 border-t border-garis pt-4 sm:flex-row sm:items-start sm:gap-4">
          <BadgeLevel2 pembanding={pembanding} />
          <p className="max-w-[60ch] text-sm leading-relaxed text-redup">
            Setiap daun level 2 menebak sama dengan induknya di level 1 ({k1.daunLevel2BerubahKelas} daun berubah tebakan). Jadi{' '}
            {k1.prediksiUjiBerbeda} dari {bulat(k1.uji.n)} tebakan uji berbeda. Yang bertambah hanya keterangan seberapa yakin.
          </p>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- panggung pohon
function Panggung({ data, pilihan, setPilihan, ke, setKe, main, setMain, terpilih, setTerpilih, pembanding, onKustom }) {
  const kecepatan = useUi((s) => s.kecepatanPohon);
  const { pohon, langkah, statistik } = data;
  const total = langkah.length;
  const keSah = Math.min(Math.max(1, ke), total);
  const peta = useMemo(() => petaSimpul(pohon), [pohon]);
  const status = useMemo(() => statusSetelah(langkah, keSah), [langkah, keSah]);
  const sekarang = langkah[keSah - 1];
  const selesai = keSah >= total;

  // Putar otomatis: maju satu langkah tiap JEDA_DASAR / kecepatan, berhenti di akhir.
  useEffect(() => {
    if (!main) return undefined;
    if (keSah >= total) {
      setMain(false);
      return undefined;
    }
    const t = setTimeout(() => setKe(keSah + 1), JEDA_DASAR / kecepatan);
    return () => clearTimeout(t);
  }, [main, keSah, total, kecepatan, setKe, setMain]);

  const ubahLangkah = (fn) => {
    setTerpilih(null);
    onKustom();
    fn();
  };

  return (
    <section id="panggung-pohon" aria-labelledby="judul-panggung-pohon" className="mt-10 scroll-mt-24 rounded-xl border border-garis bg-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="judul-panggung-pohon" className="sr-only">
          Pohon tumbuh bertahap
        </h2>
        <ToggleGroup.Root
          type="single"
          value={pilihan}
          onValueChange={(v) => v && ubahLangkah(() => setPilihan(v))}
          aria-label="Batas kedalaman pohon"
          className="inline-flex h-9 rounded-md border border-garis p-0.5"
        >
          {PILIHAN.map(([v, t]) => (
            <ToggleGroup.Item key={v} value={v} className="rounded px-3 text-sm text-redup data-[state=on]:bg-teks data-[state=on]:font-medium data-[state=on]:text-latar">
              {t}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
        <div className="flex flex-wrap items-center gap-3">
          {pilihan === 'kedalaman2' && <BadgeLevel2 pembanding={pembanding} />}
          <p className="angka text-sm text-redup">
            {statistik.simpul} simpul, {statistik.daun} daun
          </p>
        </div>
      </div>

      <div className="mt-5">
        <Kontrol
          ke={keSah}
          total={total}
          main={main}
          onMain={() => {
            setTerpilih(null);
            onKustom();
            if (!main && selesai) setKe(1);
            setMain(!main);
          }}
          onLangkah={() => ubahLangkah(() => { setMain(false); setKe(keSah + 1); })}
          onUlang={() => ubahLangkah(() => { setMain(false); setKe(1); })}
          onAkhir={() => ubahLangkah(() => { setMain(false); setKe(total); })}
          onGeser={(v) => ubahLangkah(() => { setMain(false); setKe(v); })}
        />
        {keSah === 1 && !main && (
          <p className="mt-3 text-sm text-redup">Tekan Putar untuk melihat pohon tumbuh, atau Langkah untuk maju satu per satu.</p>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <PohonId3
          pohon={pohon}
          status={status}
          sorot={terpilih ? null : sekarang?.simpul}
          terpilih={terpilih}
          onPilih={(id) => {
            setMain(false);
            setTerpilih(id === terpilih ? null : id);
          }}
          kecepatan={kecepatan}
          ikuti={!terpilih}
          tinggi={pilihan === 'penuh' ? 640 : 560}
        />
        <div className="min-w-0 border-t border-garis pt-5 lg:max-h-[560px] lg:overflow-y-auto lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5" aria-live="polite">
          <PanelSamping
            langkah={sekarang}
            ke={keSah}
            total={total}
            simpulLangkah={peta.get(sekarang.simpul)}
            simpulKlik={terpilih ? peta.get(terpilih) : null}
            onTutupKlik={() => setTerpilih(null)}
          />
        </div>
      </div>
      <p className="mt-4 text-[0.8rem] text-redup">
        Bingkai lime: langkah yang sedang dikerjakan ID3. Klik simpul mana pun untuk melihat isinya dan tabel gain lengkapnya. Kanvas bisa
        digeser. Tombol di kiri atas untuk memperbesar.
      </p>
    </section>
  );
}

export default function PohonAsli() {
  const halaman = cariHalaman(PATH);
  const [pilihan, setPilihan] = useState('kedalaman2');
  const [ke, setKe] = useState(1);
  const [main, setMain] = useState(false);
  const [terpilih, setTerpilih] = useState(null);
  // tujuan dari kasus: { simpul } → langkah "pilih" simpul itu, atau { akhir: true }
  const [tujuan, setTujuan] = useState(null);

  const query = useBertahap(pilihan);
  const kedalaman = useKedalaman();
  const id3 = useId3();

  const kasus = useKasusAktif(PATH, {
    isi: (k) => {
      const t = k.terapkan;
      setMain(false);
      setTerpilih(null);
      if (Array.isArray(t.pohon)) {
        setPilihan(t.pohon[0]);
        setTujuan({ akhir: true });
      } else {
        setPilihan(t.pohon ?? 'kedalaman2');
        setTujuan({ simpul: t.simpul?.length ? t.simpul.map(([a, v]) => `${a}=${v}`).join('/') : 'akar' });
      }
    },
    target: (k) => (Array.isArray(k.terapkan.pohon) ? 'banding-kedalaman' : 'panggung-pohon'),
  });

  // Ganti pilihan pohon (toggle atau tabel): tampilkan langsung pohon akhirnya.
  const gantiPilihan = (v) => {
    setPilihan(v);
    setMain(false);
    setTerpilih(null);
    setTujuan({ akhir: true });
  };

  // Terapkan tujuan setelah data pohon yang benar sudah datang.
  const data = query.data;
  const dataCocok = data && !query.isPlaceholderData;
  useEffect(() => {
    if (!tujuan || !dataCocok) return;
    if (tujuan.akhir) setKe(data.langkah.length);
    else {
      const i = data.langkah.findIndex((l) => l.jenis === 'pilih' && l.simpul === tujuan.simpul);
      setKe(i >= 0 ? i + 1 : 1);
    }
    setTujuan(null);
  }, [tujuan, dataCocok, data]);

  // Panel langkah perhitungan mengikuti simpul langkah sekarang/terklik, tetapi tidak berganti saat diputar.
  const simpulSekarang = data ? data.langkah[Math.min(Math.max(1, ke), data.langkah.length) - 1]?.simpul : 'akar';
  const fokus = terpilih ?? simpulSekarang ?? 'akar';
  const [simpulPanel, setSimpulPanel] = useState('akar');
  useEffect(() => {
    if (!main) setSimpulPanel(fokus);
  }, [main, fokus]);

  return (
    <>
      <KepalaHalaman halaman={halaman} pengantar={PENGANTAR[PATH]} />
      <CaraMembaca path={PATH} className="mt-8" />
      <KartuKasus path={PATH} aktif={kasus.aktif} kustom={kasus.kustom} onTerapkan={kasus.terapkan} className="mt-3" />
      <Muat query={query} kerangka={<KerangkaIsi path={PATH} />}>
        {(d) => (
          <>
            <Panggung
              data={d}
              pilihan={pilihan}
              setPilihan={gantiPilihan}
              ke={ke}
              setKe={setKe}
              main={main}
              setMain={setMain}
              terpilih={terpilih}
              setTerpilih={setTerpilih}
              pembanding={id3.data?.pembanding}
              onKustom={kasus.tandaiKustom}
            />
            <PanelLangkah
              metode="id3"
              param={kasus.aktif ? { kasus: kasus.aktif.id } : { pohon: pilihan, simpul: paramSimpul(simpulPanel) }}
              reset={kasus.aktif?.id ?? simpulPanel}
              className="mt-4"
            />
            <div className="mt-4">
              {kedalaman.data ? (
                <BandingKedalaman
                  kurva={kedalaman.data.kurva}
                  pilihan={pilihan}
                  onPilih={(v) => {
                    kasus.tandaiKustom();
                    gantiPilihan(v);
                  }}
                  pembanding={id3.data?.pembanding}
                />
              ) : (
                <Skeleton className="h-[340px]" />
              )}
            </div>
          </>
        )}
      </Muat>
      <LanjutLangkah path={PATH} />
    </>
  );
}
