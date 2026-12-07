// 03 Entropy & Gain: ID3 diajarkan dengan 12 baris contoh mini (GET /api/id3/mini).
// Stepper: ① satu keranjang + entropy → ② bola berpindah ke keranjang per jawaban → ③ bandingkan gain →
// ④ cabang murni, berhenti. Setiap bola punya layoutId sendiri, jadi Motion menganimasikan perpindahannya
// antarkeranjang. Semua angka (entropy, sisa, gain, kurva H(p)) dari API; web hanya mengelompokkan bola
// menurut nilai yang sudah ada di data untuk digambar.
import { useState } from 'react';
import { Slider, Tabs } from 'radix-ui';
import { LayoutGroup, motion } from 'motion/react';
import { useMini } from '../api/hooks.js';
import { cariHalaman } from '../halaman.js';
import { useKasusAktif } from '../hooks/useKasusAktif.js';
import { ALASAN_BERHENTI, FITUR_INFO, URUTAN_FITUR, urutkanNilai } from '../lib/fitur.js';
import { angka } from '../lib/format.js';
import { Muat } from '../components/Status.jsx';
import { KepalaHalaman, PENGANTAR } from '../components/Kerangka.jsx';
import { KerangkaIsi } from '../components/KerangkaHalaman.jsx';
import { CaraMembaca } from '../components/CaraMembaca.jsx';
import { KartuKasus } from '../components/KartuKasus.jsx';
import { PanelLangkah } from '../components/PanelLangkah.jsx';
import { LanjutLangkah } from '../components/LanjutLangkah.jsx';
import { ChartCard } from '../components/ChartCard.jsx';
import { InfoRumus } from '../components/InfoRumus.jsx';
import { NilaiEntropy } from '../components/NilaiEntropy.jsx';
import { Istilah } from '../components/Glosarium.jsx';

const PATH = '/entropy';
const EASE = [0.22, 1, 0.36, 1];
const n4 = (x) => angka(x, 4);

const LANGKAH = [
  { id: '1', judul: 'Satu keranjang' },
  { id: '2', judul: 'Ajukan pertanyaan' },
  { id: '3', judul: 'Bandingkan gain' },
  { id: '4', judul: 'Berhenti' },
];

// ---------------------------------------------------------------- bola & keranjang
function Bola({ baris, sorot, ke }) {
  const menang = baris.label === 'MENANG';
  return (
    <motion.li
      layoutId={`bola-${baris.no}`}
      layout
      transition={{ type: 'spring', stiffness: 260, damping: 28, delay: ke * 0.025 }}
      title={`Baris ${baris.no}: ${baris.pemain}, skor ${baris.skor}, ${baris.label}`}
      aria-label={`Baris ${baris.no}, ${baris.label}`}
      className={`angka flex size-8 shrink-0 items-center justify-center rounded-full text-[0.78rem] font-medium sm:size-9 ${
        menang ? 'bg-bola-menang text-bola-menang-teks' : 'bg-bola-tidak text-bola-tidak-teks'
      } ${sorot ? 'outline-2 outline-offset-2 outline-dashed outline-teks' : ''}`}
    >
      {baris.no}
    </motion.li>
  );
}

function MeterEntropy({ H, kecil = false }) {
  return (
    <span className={`block overflow-hidden rounded-full bg-jalur ${kecil ? 'h-1.5' : 'h-2.5'}`} aria-hidden="true">
      <motion.span
        className="block h-full origin-left rounded-full bg-teks/70"
        initial={false}
        animate={{ scaleX: H }}
        transition={{ duration: 0.5, ease: EASE }}
      />
    </span>
  );
}

function Keranjang({ judul, baris, rincian, sorotan, ditonjolkan }) {
  return (
    <div
      className={`flex min-w-0 flex-col rounded-xl border p-3 transition-colors duration-300 sm:p-4 ${
        ditonjolkan ? 'border-lime/70 cetak:border-isi' : 'border-garis'
      }`}
    >
      <p className="flex flex-col gap-x-2 sm:flex-row sm:items-baseline sm:justify-between">
        <span className="text-[0.82rem] font-semibold break-words sm:text-base">{judul}</span>
        {rincian && <span className="angka text-[0.75rem] text-redup">{rincian.n} bola</span>}
      </p>
      <ul className="mt-3 flex min-h-[5.5rem] flex-1 flex-wrap content-start gap-1.5 sm:gap-2" aria-label={`Keranjang ${judul}`}>
        {baris.map((b, i) => (
          <Bola key={b.no} baris={b} sorot={sorotan.includes(b.no)} ke={i} />
        ))}
        {baris.length === 0 && <li className="self-center text-sm text-redup">kosong</li>}
      </ul>
      {rincian && (
        <div className="mt-3 border-t border-garis pt-3">
          <div className="flex flex-col items-start gap-x-3 gap-y-1 text-[0.75rem] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:text-[0.82rem]">
            <span className="angka">
              <span className="text-bola-menang">{rincian.MENANG}</span>
              <span className="text-redup"> : </span>
              {rincian.TIDAK}
            </span>
            <NilaiEntropy n={rincian.n} H={rincian.H} />
          </div>
          <div className="mt-1.5">
            <MeterEntropy H={rincian.H} kecil />
          </div>
        </div>
      )}
    </div>
  );
}

// Kelompokkan bola menurut nilai atribut (urutan baca), berpasangan dengan rincian gain dari API.
function kelompok(mini, atribut) {
  const rg = mini.gain.find((g) => g.atribut === atribut);
  return urutkanNilai(atribut, rg.rincian, (r) => r.nilai).map((r) => ({
    nilai: r.nilai,
    rincian: r,
    baris: mini.baris.filter((b) => b[atribut] === r.nilai),
  }));
}

// ---------------------------------------------------------------- panel penjelas tiap langkah
function teksEntropyAwal(dist) {
  const n = dist.MENANG + dist.TIDAK;
  return `−(${dist.MENANG}/${n})·log₂(${dist.MENANG}/${n}) − (${dist.TIDAK}/${n})·log₂(${dist.TIDAK}/${n})`;
}

function PenjelasKeranjang({ mini }) {
  return (
    <div>
      <p className="leading-relaxed">
        Ada <span className="text-bola-menang">{mini.distribusi.MENANG} bola hijau</span> (menang) dan {mini.distribusi.TIDAK} bola abu
        (tidak). Kalau kamu mengambil satu bola tanpa melihat, seberapa yakin kamu menebak warnanya?
      </p>
      <p className="mt-5 text-sm text-redup">
        <Istilah id="entropy">Entropy</Istilah> (tingkat kebingungan) keranjang ini
      </p>
      <p className="angka mt-1 text-[2.4rem] leading-none font-medium">{n4(mini.entropy)}</p>
      <div className="mt-3">
        <MeterEntropy H={mini.entropy} />
        <p className="mt-1 flex justify-between text-[0.75rem] text-redup">
          <span>0 pasti</span>
          <span>1 lempar koin</span>
        </p>
      </div>
      <p className="angka mt-4 overflow-x-auto text-[0.8rem] whitespace-nowrap text-redup">H = {teksEntropyAwal(mini.distribusi)}</p>
      <p className="mt-4 text-sm leading-relaxed text-redup">Hampir 1: sangat membingungkan. Tugas ID3: mencari pertanyaan yang menurunkannya.</p>
    </div>
  );
}

function PemilihPertanyaan({ atribut, onPilih }) {
  return (
    <div role="radiogroup" aria-label="Pertanyaan yang diajukan" className="flex flex-wrap gap-2">
      {URUTAN_FITUR.map((a) => (
        <button
          key={a}
          type="button"
          role="radio"
          aria-checked={atribut === a}
          onClick={() => onPilih(a)}
          className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
            atribut === a ? 'border-teks bg-teks text-latar' : 'border-garis text-redup hover:border-teks/40 hover:text-teks'
          }`}
        >
          {FITUR_INFO[a].pertanyaan}
        </button>
      ))}
    </div>
  );
}

function PenjelasGain({ mini, atribut }) {
  const rg = mini.gain.find((g) => g.atribut === atribut);
  const muncul = rg.rincian.filter((r) => r.n > 0);
  return (
    <div>
      <p className="leading-relaxed">
        Bola dipisah menurut jawaban <span className="font-medium">{FITUR_INFO[atribut].pertanyaan.toLowerCase()}</span> Lihat warna di
        tiap keranjang: makin seragam, makin kecil entropy-nya.
      </p>
      <dl className="mt-5 space-y-3">
        <div>
          <dt className="text-sm text-redup">Sisa kebingungan (rata-rata entropy, ditimbang banyak bola)</dt>
          <dd className="angka mt-1 text-[0.82rem] leading-relaxed">
            <span className="text-redup">{muncul.map((r) => `${r.n}/${mini.n}·${n4(r.H)}`).join(' + ')}</span>
            <span className="block text-[1.05rem]">= {n4(rg.sisa)}</span>
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-sm text-redup">
            <Istilah id="gain">Gain</Istilah> = entropy awal − sisa
            <InfoRumus
              label="Information gain"
              rumus={'Gain(S, A) = H(S) − Σ (|Sᵥ| / |S|)·H(Sᵥ)'}
              arti="Berapa banyak kebingungan yang hilang setelah pertanyaan A dijawab."
            />
          </dt>
          <dd className="angka mt-1 flex items-baseline gap-2">
            <span className="text-[0.95rem] text-redup">
              {n4(rg.hInduk)} − {n4(rg.sisa)} =
            </span>
            <motion.span key={atribut} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[2.2rem] leading-none font-medium">
              {n4(rg.gain)}
            </motion.span>
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-sm leading-relaxed text-redup">Coba keempat pertanyaan, lalu lanjut ke langkah 3 untuk membandingkannya.</p>
    </div>
  );
}

function PenjelasBanding({ mini, atribut }) {
  const urut = [...mini.gain].sort((a, b) => b.gain - a.gain);
  const maks = urut[0].gain;
  return (
    <div>
      <p className="leading-relaxed">ID3 selalu memilih pertanyaan dengan gain terbesar.</p>
      <ol className="mt-5 space-y-4" aria-label="Gain keempat pertanyaan, dari terbesar">
        {urut.map((g, i) => (
          <li key={g.atribut}>
            <p className="flex items-baseline justify-between gap-3 text-sm">
              <span className={i === 0 ? 'font-semibold' : g.atribut === atribut ? 'text-teks' : 'text-redup'}>
                {FITUR_INFO[g.atribut].pertanyaan}
              </span>
              <span className="angka">{n4(g.gain)}</span>
            </p>
            <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-jalur" aria-hidden="true">
              <motion.span
                className={`block h-full origin-left rounded-full ${i === 0 ? 'bg-lime cetak:bg-isi' : 'bg-teks/35'}`}
                style={{ width: `${Math.max(0.8, (g.gain / maks) * 100)}%` }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, delay: i * 0.12, ease: EASE }}
              />
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-sm leading-relaxed text-redup">
        Pertanyaan tembakan menghapus seluruh kebingungan: gain-nya sama dengan entropy awal. Pertanyaan mode hampir tidak mengubah apa-apa.
      </p>
    </div>
  );
}

function PenjelasBerhenti({ mini }) {
  const akar = mini.pohon;
  if (akar.jenis !== 'cabang') return null;
  return (
    <div>
      <p className="leading-relaxed">
        Setelah ditanya soal tembakan, setiap keranjang tinggal satu warna. Keranjang yang <Istilah id="murni">murni</Istilah> (isinya
        satu warna) tidak perlu ditanya lagi. Ia menjadi <Istilah id="daun">daun</Istilah> (ujung pohon yang berisi tebakan).
      </p>
      <div className="mt-6 flex flex-col items-center">
        <div className="rounded-lg border border-lime px-4 py-2 text-center text-sm font-medium cetak:border-isi">
          {FITUR_INFO[akar.atribut].pertanyaan}
        </div>
        <div className="h-4 w-px bg-teks/30" aria-hidden="true" />
        <ul className="grid w-full grid-cols-3 gap-2 border-t border-teks/30 pt-4">
          {urutkanNilai(akar.atribut, akar.cabang, (c) => c.nilai).map(({ nilai, simpul }) => (
            <li key={nilai} className="text-center">
              <p className="text-[0.78rem] text-redup">{nilai}</p>
              <p
                className={`mt-1 rounded-md px-2 py-1.5 text-sm font-semibold ${
                  simpul.kelas === 'MENANG' ? 'bg-bola-menang text-bola-menang-teks' : 'bg-bola-tidak text-bola-tidak-teks'
                }`}
              >
                {simpul.kelas}
              </p>
              <p className="angka mt-1 text-[0.75rem] text-redup">
                {simpul.distribusi.MENANG} : {simpul.distribusi.TIDAK}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-5 text-sm leading-relaxed text-redup">
        {ALASAN_BERHENTI.murni} Hasilnya pohon dengan satu pertanyaan dan {mini.statistik.daun} daun. Data asli jauh lebih tercampur,
        jadi di sana pohonnya perlu bertanya lebih dari sekali.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- panggung
function Panggung({ mini, langkah, setLangkah, atribut, setAtribut }) {
  const sorotan = mini.sorotan.baris;
  const dikelompokkan = langkah === '1' ? null : langkah === '4' ? mini.akar : atribut;
  const grup = dikelompokkan ? kelompok(mini, dikelompokkan) : null;
  const pemenang = mini.urutanGain[0];

  return (
    <section id="panggung" aria-labelledby="judul-panggung" className="mt-10 scroll-mt-24 rounded-xl border border-garis bg-panel p-5 sm:p-6">
      <h2 id="judul-panggung" className="sr-only">
        Contoh mini: 12 bola dalam keranjang
      </h2>
      <Tabs.Root value={langkah} onValueChange={setLangkah}>
        <Tabs.List aria-label="Langkah contoh mini" className="-mx-1 flex gap-1 overflow-x-auto pb-1">
          {LANGKAH.map((l) => (
            <Tabs.Trigger
              key={l.id}
              value={l.id}
              className="group flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-redup transition-colors hover:text-teks data-[state=active]:bg-teks/[0.07] data-[state=active]:text-teks"
            >
              <span className="angka flex size-6 items-center justify-center rounded-full border border-garis text-[0.75rem] group-data-[state=active]:border-transparent group-data-[state=active]:bg-lime group-data-[state=active]:text-pitch cetak:group-data-[state=active]:bg-isi cetak:group-data-[state=active]:text-offwhite">
                {l.id}
              </span>
              {l.judul}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs.Root>

      {langkah === '2' && (
        <div className="mt-5">
          <PemilihPertanyaan atribut={atribut} onPilih={setAtribut} />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
        <LayoutGroup id="keranjang-mini">
          {grup ? (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {grup.map((k) => (
                <Keranjang
                  key={`${dikelompokkan}-${k.nilai}`}
                  judul={k.nilai}
                  baris={k.baris}
                  rincian={k.rincian}
                  sorotan={sorotan}
                  ditonjolkan={dikelompokkan === pemenang && (langkah === '3' || langkah === '4')}
                />
              ))}
            </div>
          ) : (
            <Keranjang judul="Semua baris" baris={mini.baris} rincian={null} sorotan={sorotan} />
          )}
        </LayoutGroup>

        <div className="min-w-0 border-t border-garis pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8" aria-live="polite">
          {langkah === '1' && <PenjelasKeranjang mini={mini} />}
          {langkah === '2' && <PenjelasGain mini={mini} atribut={atribut} />}
          {langkah === '3' && <PenjelasBanding mini={mini} atribut={atribut} />}
          {langkah === '4' && <PenjelasBerhenti mini={mini} />}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-garis pt-4">
        <p className="text-[0.82rem] text-redup">
          <span className="mr-2 inline-block size-3 rounded-full bg-bola-menang align-middle" aria-hidden="true" />
          menang
          <span className="mr-2 ml-4 inline-block size-3 rounded-full bg-bola-tidak align-middle" aria-hidden="true" />
          tidak
          <span className="mr-2 ml-4 inline-block size-3 rounded-full outline-1 outline-offset-1 outline-dashed outline-teks align-middle" aria-hidden="true" />
          baris {sorotan.join(' dan ')}
        </p>
        {langkah !== '4' && (
          <button
            type="button"
            onClick={() => setLangkah(String(Number(langkah) + 1))}
            className="inline-flex h-9 items-center rounded-md bg-teks px-4 text-sm font-medium text-latar hover:bg-teks/85"
          >
            Lanjut ke langkah {Number(langkah) + 1}
          </button>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- tabel 12 baris
function TabelMini({ mini, atribut }) {
  const sorotan = mini.sorotan.baris;
  return (
    <section aria-labelledby="judul-tabel-mini" className="min-w-0 rounded-xl border border-garis bg-panel p-5 sm:p-6 lg:col-span-7">
      <h2 id="judul-tabel-mini" className="text-[1.05rem] font-semibold">
        12 baris contoh
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-redup">Enam pertandingan dari data latih asli, dilihat dari sisi kedua pemain.</p>
      <div className="relative mt-4 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm">
          <thead>
            <tr className="text-left text-redup">
              <th scope="col" className="py-2 pr-3 font-normal">#</th>
              <th scope="col" className="py-2 pr-3 font-normal">Pemain</th>
              <th scope="col" className="py-2 pr-3 font-normal">Skor</th>
              {URUTAN_FITUR.map((f) => (
                <th key={f} scope="col" className={`py-2 pr-3 font-normal ${f === atribut ? 'text-teks' : ''}`}>
                  {FITUR_INFO[f].label}
                </th>
              ))}
              <th scope="col" className="py-2 font-normal">Label</th>
            </tr>
          </thead>
          <tbody>
            {mini.baris.map((b) => (
              <tr key={b.no} className={`border-t border-garis ${sorotan.includes(b.no) ? 'bg-teks/[0.05]' : ''}`}>
                <td className="angka py-2 pr-3">{b.no}</td>
                <td className="py-2 pr-3 whitespace-nowrap">{b.pemain}</td>
                <td className="angka py-2 pr-3">{b.skor}</td>
                {URUTAN_FITUR.map((f) => (
                  <td key={f} className={`py-2 pr-3 ${f === atribut ? 'font-semibold' : 'text-redup'}`}>
                    {b[f]}
                  </td>
                ))}
                <td className={`py-2 font-semibold ${b.label === 'MENANG' ? 'text-bola-menang' : ''}`}>{b.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 border-l-2 border-teks/40 pl-3 text-sm leading-relaxed text-redup">{mini.sorotan.teks}</p>
    </section>
  );
}

// ---------------------------------------------------------------- kurva H(p)
function KurvaEntropy({ kurva }) {
  const [ke, setKe] = useState(30);
  const L = 300;
  const T = 150;
  const x = (p) => 12 + p * (L - 24);
  const y = (H) => T - 12 - H * (T - 36);
  const jalur = kurva.map((t, i) => `${i ? 'L' : 'M'}${x(t.p).toFixed(1)},${y(t.H).toFixed(1)}`).join(' ');
  const titik = kurva[ke];
  const menang = Math.round(titik.p * 100);
  return (
    <ChartCard
      className="lg:col-span-5"
      judul="Entropy 0 berarti pasti, 1 berarti lempar koin"
      namaFile="kurva-entropy"
      keterangan="Geser bagian bola hijau di keranjang. Entropy paling tinggi saat hijau dan abu sama banyak."
    >
      <svg viewBox={`0 0 ${L} ${T}`} className="w-full" role="img" aria-label="Kurva entropy H(p) terhadap bagian menang p">
        <line x1={x(0)} x2={x(1)} y1={y(0)} y2={y(0)} className="stroke-garis" strokeWidth="1" />
        <line x1={x(0.5)} x2={x(0.5)} y1={y(0)} y2={y(1)} className="stroke-garis" strokeWidth="1" strokeDasharray="3 3" />
        <path d={jalur} fill="none" className="stroke-teks/60" strokeWidth="2" />
        <motion.circle
          r="6"
          className="fill-lime stroke-latar cetak:fill-[var(--isi-menang)]"
          strokeWidth="2"
          initial={false}
          animate={{ cx: x(titik.p), cy: y(titik.H) }}
          transition={{ type: 'spring', stiffness: 400, damping: 34 }}
        />
        <text x={x(0)} y={T - 1} className="fill-[var(--teks-redup)] text-[9px]">0%</text>
        <text x={x(0.5)} y={T - 1} textAnchor="middle" className="fill-[var(--teks-redup)] text-[9px]">50%</text>
        <text x={x(1)} y={T - 1} textAnchor="end" className="fill-[var(--teks-redup)] text-[9px]">100%</text>
        <text x={x(0.5)} y={y(1) - 6} textAnchor="middle" className="fill-[var(--teks-redup)] text-[9px]">lempar koin</text>
      </svg>
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <p className="text-sm">
          <span className="angka">{menang}%</span> hijau, <span className="angka">{100 - menang}%</span> abu
        </p>
        <p className="angka text-[1.4rem] font-medium">H = {n4(titik.H)}</p>
      </div>
      <Slider.Root
        value={[ke]}
        onValueChange={([v]) => setKe(v)}
        min={0}
        max={kurva.length - 1}
        step={1}
        className="relative mt-3 flex h-6 w-full touch-none items-center select-none"
      >
        <Slider.Track className="relative h-1.5 grow rounded-full bg-jalur">
          <Slider.Range className="absolute h-full rounded-full bg-teks/40" />
        </Slider.Track>
        <Slider.Thumb
          aria-label="Bagian bola hijau (menang)"
          aria-valuetext={`${menang} persen menang, entropy ${n4(titik.H)}`}
          className="block size-5 rounded-full border-2 border-teks bg-latar shadow"
        />
      </Slider.Root>
    </ChartCard>
  );
}

// ---------------------------------------------------------------- halaman
export default function EntropyGain() {
  const halaman = cariHalaman(PATH);
  const query = useMini();
  const [langkah, setLangkahMentah] = useState('1');
  const [atribut, setAtributMentah] = useState('keunggulan_rating');

  const kasus = useKasusAktif(PATH, {
    isi: (k) => {
      setAtributMentah(k.terapkan.atribut);
      setLangkahMentah('2');
    },
    target: () => 'panggung',
  });
  const setLangkah = (v) => {
    setLangkahMentah(v);
    if (v !== '2') kasus.tandaiKustom();
  };
  const setAtribut = (a) => {
    setAtributMentah(a);
    if (a !== kasus.aktif?.terapkan.atribut) kasus.tandaiKustom();
  };

  return (
    <>
      <KepalaHalaman halaman={halaman} pengantar={PENGANTAR[PATH]} />
      <CaraMembaca path={PATH} className="mt-8" />
      <KartuKasus path={PATH} aktif={kasus.aktif} kustom={kasus.kustom} onTerapkan={kasus.terapkan} className="mt-3" />
      <Muat query={query} kerangka={<KerangkaIsi path={PATH} />}>
        {(mini) => (
          <>
            <Panggung mini={mini} langkah={langkah} setLangkah={setLangkah} atribut={atribut} setAtribut={setAtribut} />
            <PanelLangkah
              metode="id3"
              param={kasus.aktif ? { kasus: kasus.aktif.id } : { data: 'mini' }}
              reset={kasus.aktif?.id}
              className="mt-4"
            />
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <TabelMini mini={mini} atribut={langkah === '1' ? null : langkah === '4' ? mini.akar : atribut} />
              <KurvaEntropy kurva={mini.kurvaEntropy} />
            </div>
          </>
        )}
      </Muat>
      <LanjutLangkah path={PATH} />
    </>
  );
}

