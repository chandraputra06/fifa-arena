// 06 Aturan & Telusur: 9 aturan dalam bahasa manusia (keyakinan latih + akurasi uji per aturan, GET /api/id3),
// telusur pertandingan nyata T1–T4 (GET /api/id3/telusur) dengan jalur yang menyala berurutan dan kartu
// prediksi ↔ hasil asli yang bisa dibalik, serta simulator 4 fitur (POST /api/id3/prediksi).
// Semua angka, kelas, dan jalur dari server; web hanya menata dan menganimasikan.
import { useEffect, useMemo, useState } from 'react';
import { Tabs, ToggleGroup } from 'radix-ui';
import { motion } from 'motion/react';
import { Check, RefreshCw, X } from 'lucide-react';
import { useId3, usePrediksi, useTelusur } from '../api/hooks.js';
import { cariHalaman } from '../halaman.js';
import { useKasusAktif } from '../hooks/useKasusAktif.js';
import { useKurangiGerak } from '../hooks/useKurangiGerak.js';
import { gulirKeId } from '../hooks/useLenis.js';
import { FITUR_INFO, URUTAN_FITUR } from '../lib/fitur.js';
import { persen, tandaPlus } from '../lib/format.js';
import { Muat } from '../components/Status.jsx';
import { KepalaHalaman, PENGANTAR } from '../components/Kerangka.jsx';
import { KerangkaIsi } from '../components/KerangkaHalaman.jsx';
import { CaraMembaca } from '../components/CaraMembaca.jsx';
import { KartuKasus } from '../components/KartuKasus.jsx';
import { PanelLangkah } from '../components/PanelLangkah.jsx';
import { LanjutLangkah } from '../components/LanjutLangkah.jsx';
import { PohonId3 } from '../components/PohonId3.jsx';
import { PilKelas, paramSimpul } from '../components/RincianSimpul.jsx';
import { Istilah } from '../components/Glosarium.jsx';

const PATH = '/aturan';
const EASE = [0.22, 1, 0.36, 1];
const JEDA_NYALA = 520; // ms antarsimpul saat jalur menyala
const idDom = (id) => `aturan-${id.replace(/[^a-zA-Z0-9]+/g, '-')}`;
const INPUT_AWAL = { keunggulan_rating: 'SETARA', penguasaan_bola: 'IMBANG', tepat_sasaran: 'LEBIH', mode: 'RANKED' };

// ---------------------------------------------------------------- A. sembilan aturan
function Meter({ nilai, warna, label, detail }) {
  return (
    <div>
      <p className="flex items-baseline justify-between gap-2 text-[0.78rem]">
        <span className="flex items-center gap-1.5 text-redup">
          <span className={`inline-block h-0.5 w-3 rounded-full ${warna}`} aria-hidden="true" />
          {label}
        </span>
        <span>
          <span className="angka text-teks">{persen(nilai, 1)}</span> <span className="angka text-redup">{detail}</span>
        </span>
      </p>
      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-jalur" aria-hidden="true">
        <motion.span
          className={`block h-full rounded-full ${warna}`}
          initial={{ width: 0 }}
          whileInView={{ width: `${nilai * 100}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: EASE }}
        />
      </span>
    </div>
  );
}

function KartuAturan({ a, sorot }) {
  return (
    <motion.li
      layout
      id={idDom(a.id)}
      transition={{ type: 'spring', stiffness: 300, damping: 32 }}
      className={`scroll-mt-28 rounded-xl border bg-panel p-4 transition-[border-color,box-shadow] duration-300 sm:p-5 ${
        sorot ? 'border-teks ring-2 ring-teks/20' : 'border-garis'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        {a.syarat.map((s) => (
          <span key={s.atribut} className="rounded-md bg-teks/[0.07] px-2 py-0.5 text-[0.78rem]">
            {FITUR_INFO[s.atribut].label} <span className="font-semibold">{s.nilai}</span>
          </span>
        ))}
        <span className="text-redup" aria-hidden="true">
          →
        </span>
        <PilKelas kelas={a.kelas} />
      </div>
      <p className="mt-3 max-w-[62ch] text-[0.95rem] leading-relaxed">{a.kalimat}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Meter
          nilai={a.keyakinanLatih}
          warna="bg-seri-latih"
          label="Yakin di data latih"
          detail={`(${a.kelas === 'MENANG' ? a.latihMenang : a.latihTidak}/${a.latihN})`}
        />
        <Meter nilai={a.akurasiUji} warna="bg-seri-uji" label="Benar di data uji" detail={`(${a.ujiBenar}/${a.ujiN})`} />
      </div>
    </motion.li>
  );
}

function DaftarAturan({ aturan, sorot }) {
  const [urutan, setUrutan] = useState('pohon');
  const tampil = useMemo(() => {
    if (urutan === 'yakin') return [...aturan].sort((x, y) => y.keyakinanLatih - x.keyakinanLatih);
    // urutan pohon: tembakan LEBIH → SAMA → KURANG, lalu bola DOMINAN → IMBANG → TERTEKAN
    const posisi = (a) =>
      a.syarat.map((s) => {
        const u = FITUR_INFO[s.atribut].urutan;
        return u.length - 1 - u.indexOf(s.nilai);
      });
    return [...aturan].sort((x, y) => {
      const [p, q] = [posisi(x), posisi(y)];
      return p[0] - q[0] || (p[1] ?? 0) - (q[1] ?? 0);
    });
  }, [aturan, urutan]);

  return (
    <section aria-labelledby="judul-aturan" className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="judul-aturan" className="text-[1.6rem] leading-tight font-semibold tracking-tight">
            {aturan.length} aturan dari pohon kedalaman 2
          </h2>
          <p className="mt-2 max-w-[64ch] leading-relaxed text-redup">
            Setiap <Istilah id="daun">daun</Istilah> (ujung pohon) adalah satu aturan. Garis oranye: seberapa yakin aturan itu di data
            latih (bahan belajar). Garis biru: seberapa sering aturan itu benar di data uji (ujian November).
          </p>
        </div>
        <ToggleGroup.Root
          type="single"
          value={urutan}
          onValueChange={(v) => v && setUrutan(v)}
          aria-label="Urutan aturan"
          className="inline-flex h-9 rounded-md border border-garis p-0.5"
        >
          {[
            ['pohon', 'Urutan pohon'],
            ['yakin', 'Paling yakin'],
          ].map(([v, t]) => (
            <ToggleGroup.Item key={v} value={v} className="rounded px-3 text-sm text-redup data-[state=on]:bg-teks/10 data-[state=on]:text-teks">
              {t}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      </div>
      <ul className="mt-6 grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        {tampil.map((a) => (
          <KartuAturan key={a.id} a={a} sorot={a.id === sorot} />
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- B. jalur menyala
// Menyalakan simpul jalur satu per satu. Mengembalikan jumlah simpul yang sudah menyala.
function useNyala(jalur) {
  const kurangiGerak = useKurangiGerak();
  const kunci = jalur?.map((j) => j.id).join('|') ?? '';
  const [nyala, setNyala] = useState(0);
  useEffect(() => {
    if (!jalur) return undefined;
    if (kurangiGerak) {
      setNyala(jalur.length);
      return undefined;
    }
    setNyala(1);
    let ke = 1;
    const t = setInterval(() => {
      ke += 1;
      setNyala(ke);
      if (ke >= jalur.length) clearInterval(t);
    }, JEDA_NYALA);
    return () => clearInterval(t);
  }, [kunci, kurangiGerak]);
  return Math.min(nyala, jalur?.length ?? 0);
}

// Satu baris fitur: nilai mentah → kategori, ditanya ke-berapa atau diabaikan.
function BarisFitur({ fitur, mentah, kategori, urutanTanya }) {
  const diabaikan = urutanTanya < 0;
  return (
    <li className={`flex items-baseline justify-between gap-3 border-t border-garis py-2 text-sm first:border-t-0 ${diabaikan ? 'text-redup' : ''}`}>
      <span className="min-w-0">
        <span className="block">{FITUR_INFO[fitur].label}</span>
        <span className="text-[0.75rem] text-redup">{diabaikan ? 'tidak ditanyakan' : `ditanya ke-${urutanTanya + 1}`}</span>
      </span>
      <span className="text-right whitespace-nowrap">
        {mentah && <span className="angka mr-1.5 text-[0.78rem] text-redup">{mentah} →</span>}
        <span className={diabaikan ? 'line-through decoration-redup/60' : 'font-semibold'}>{kategori}</span>
      </span>
    </li>
  );
}

function KartuBalik({ t, siap }) {
  const [balik, setBalik] = useState(false);
  useEffect(() => setBalik(false), [t.kode, t.idPemain]);
  const ikon = t.benar ? <Check className="size-4" aria-hidden="true" /> : <X className="size-4" aria-hidden="true" />;
  const sisi = 'absolute inset-0 flex flex-col rounded-xl border p-5 backface-hidden';
  return (
    <div className="perspective-[1100px]">
      <motion.button
        type="button"
        onClick={() => setBalik((b) => !b)}
        disabled={!siap}
        aria-label={balik ? `Hasil asli ${t.hasil}. Klik untuk melihat prediksi lagi.` : `Prediksi ${t.prediksi}. Klik untuk melihat hasil asli.`}
        animate={{ rotateY: balik ? 180 : 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="relative block h-48 w-full text-left transform-3d disabled:cursor-wait"
      >
        <span className={`${sisi} border-lime/70 bg-panel cetak:border-isi`}>
          <span className="text-sm text-redup">Prediksi ID3</span>
          <span className="mt-2">
            <PilKelas kelas={t.prediksi} className="text-[1.05rem]" />
          </span>
          <span className="mt-2 text-sm">
            keyakinan daun <span className="angka">{persen(t.keyakinan, 1)}</span>
          </span>
          <span className="mt-auto inline-flex items-center gap-1.5 text-sm text-redup">
            <RefreshCw className="size-3.5" aria-hidden="true" /> {siap ? 'Balik untuk melihat hasil asli' : 'Menelusuri pohon…'}
          </span>
        </span>
        <span className={`${sisi} rotate-y-180 ${t.benar ? 'border-menang/60' : 'border-kalah/70'} bg-panel`}>
          <span className="text-sm text-redup">Hasil asli</span>
          <span className="mt-2 flex items-baseline gap-3">
            <span className="angka text-[1.8rem] leading-none font-medium">{t.skor}</span>
            <span className="text-[1.05rem] font-semibold">{t.hasil}</span>
          </span>
          <span className={`mt-3 inline-flex items-center gap-1.5 text-sm font-medium ${t.benar ? 'text-menang cetak:text-[var(--bola-menang)]' : 'text-kalah'}`}>
            {ikon}
            {t.benar ? 'Tebakan benar' : 'Tebakan salah'} <span className="angka">({t.jenis})</span>
          </span>
          <span className="mt-auto inline-flex items-center gap-1.5 text-sm text-redup">
            <RefreshCw className="size-3.5" aria-hidden="true" /> Balik untuk melihat prediksi
          </span>
        </span>
      </motion.button>
    </div>
  );
}

function PanelTelusur({ t, siap }) {
  const urutanTanya = (f) => t.jalur.findIndex((j) => j.atribut === f && j.jenis === 'cabang');
  const m = t.mentah;
  const mentah = {
    keunggulan_rating: `${tandaPlus(m.selisih_rating, 2)}`,
    penguasaan_bola: `${m.penguasaan_bola}%`,
    tepat_sasaran: `${m.tepat_sasaran} vs ${m.tepat_lawan}`,
    mode: null,
  };
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-redup">
          <span className="angka">{t.kode}</span>, <span className="angka">{t.waktu.slice(0, 16)}</span>
        </p>
        <p className="mt-1 text-[1.1rem] font-semibold">
          {t.pemain} <span className="font-normal text-redup">lawan</span> {t.lawan}
        </p>
        <ul className="mt-3">
          {URUTAN_FITUR.map((f) => (
            <BarisFitur key={f} fitur={f} mentah={mentah[f]} kategori={t.fitur[f]} urutanTanya={urutanTanya(f)} />
          ))}
        </ul>
      </div>
      <KartuBalik t={t} siap={siap} />
    </div>
  );
}

function Simulator({ input, setInput, hasil }) {
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        {URUTAN_FITUR.map((f) => {
          const dipakai = hasil?.fiturDipakai.includes(f);
          return (
            <div key={f}>
              <p className="flex items-baseline justify-between text-sm">
                <span>{FITUR_INFO[f].pertanyaan}</span>
                {hasil && <span className="text-[0.75rem] text-redup">{dipakai ? 'ditanyakan' : 'diabaikan'}</span>}
              </p>
              <ToggleGroup.Root
                type="single"
                value={input[f]}
                onValueChange={(v) => v && setInput({ ...input, [f]: v })}
                aria-label={FITUR_INFO[f].pertanyaan}
                className={`mt-1.5 grid grid-cols-3 rounded-md border border-garis p-0.5 transition-opacity ${hasil && !dipakai ? 'opacity-60' : ''}`}
              >
                {[...FITUR_INFO[f].urutan].reverse().map((v) => (
                  <ToggleGroup.Item
                    key={v}
                    value={v}
                    className="h-8 rounded text-[0.78rem] text-redup data-[state=on]:bg-teks data-[state=on]:font-medium data-[state=on]:text-latar"
                  >
                    {v}
                  </ToggleGroup.Item>
                ))}
              </ToggleGroup.Root>
            </div>
          );
        })}
      </div>
      {hasil && (
        <div className="rounded-xl border border-lime/70 p-5 cetak:border-isi" aria-live="polite">
          <p className="text-sm text-redup">Tebakan ID3</p>
          <p className="mt-2 flex flex-wrap items-center gap-3">
            <PilKelas kelas={hasil.kelas} className="text-[1.05rem]" />
            <span className="text-sm">
              keyakinan <span className="angka">{persen(hasil.keyakinan, 1)}</span>
            </span>
          </p>
          <p className="mt-3 text-sm leading-relaxed text-redup">
            ID3 tidak menanyakan {hasil.fiturDiabaikan.map((f) => FITUR_INFO[f].label.toLowerCase()).join(' dan ')}. Ubah jawabannya:
            tebakannya tetap sama, karena pertanyaan itu tidak ada di jalurnya.
          </p>
        </div>
      )}
    </div>
  );
}

function Penelusur({ pohon, kasusT, kasus, mode, setMode, input, setInput }) {
  const aktifT = kasus.aktif?.terapkan.kode ? kasus.aktif : null;
  // pertandingan terakhir yang dipilih tetap tampil walau kasusnya sudah "kustom" (mis. pindah ke simulator)
  const [pilihT, setPilihT] = useState(kasusT[0]);
  useEffect(() => {
    if (aktifT) setPilihT(aktifT);
  }, [aktifT]);
  const t = aktifT ?? pilihT;
  const telusur = useTelusur(t?.terapkan.kode, t?.terapkan.idPemain);
  const prediksi = usePrediksi(input);

  const jalurData = mode === 'telusur' ? telusur.data?.jalur : prediksi.data?.jalur;
  const nyala = useNyala(jalurData);
  const jalurNyala = jalurData?.slice(0, nyala).map((j) => j.id) ?? [];
  const selesai = jalurData && nyala >= jalurData.length;

  return (
    <section id="telusur" data-tur="telusur" aria-labelledby="judul-telusur" className="mt-16 scroll-mt-24">
      <h2 id="judul-telusur" className="text-[1.6rem] leading-tight font-semibold tracking-tight">
        Menebak dengan pohon
      </h2>
      <p className="mt-2 max-w-[64ch] leading-relaxed text-redup">
        Menebak dengan pohon mirip main tebak-tebakan. Mulai dari akar (pertanyaan pertama), jawab satu per satu, sampai tiba di daun.
        Pilih pertandingan nyata dari data uji, atau susun jawabanmu sendiri di simulator.
      </p>
      <div className="mt-6 rounded-xl border border-garis bg-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs.Root value={mode} onValueChange={setMode}>
            <Tabs.List aria-label="Cara menelusuri" className="inline-flex h-9 rounded-md border border-garis p-0.5">
              {[
                ['telusur', 'Pertandingan nyata'],
                ['simulator', 'Simulator'],
              ].map(([v, l]) => (
                <Tabs.Trigger key={v} value={v} className="rounded px-3 text-sm text-redup data-[state=active]:bg-teks data-[state=active]:font-medium data-[state=active]:text-latar">
                  {l}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
          </Tabs.Root>
          {mode === 'telusur' && (
            <div role="group" aria-label="Pertandingan" className="flex flex-wrap gap-1.5">
              {kasusT.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => kasus.terapkan(k)}
                  aria-pressed={t?.id === k.id}
                  title={k.judul}
                  className="inline-flex h-9 items-center gap-2 rounded-md border border-garis px-3 text-sm hover:border-teks/40 aria-pressed:border-teks aria-pressed:bg-teks/[0.07]"
                >
                  <span className="angka text-[0.75rem] text-redup">{k.id}</span>
                  <span className="hidden sm:inline">{k.judul}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <PohonId3 pohon={pohon} jalurNyala={jalurNyala} sorot={jalurNyala.at(-1) ?? null} tinggi={540} ikuti />
          <div className="min-w-0 border-t border-garis pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
            {mode === 'telusur' ? (
              telusur.data ? (
                <PanelTelusur t={telusur.data} siap={selesai} />
              ) : (
                <div className="h-[420px] animate-pulse rounded-lg bg-teks/5" />
              )
            ) : (
              <Simulator input={input} setInput={setInput} hasil={selesai ? prediksi.data : null} />
            )}
          </div>
        </div>
        {mode === 'telusur' && t && (
          <p className="mt-4 border-l-2 border-teks/40 pl-3 text-sm leading-relaxed text-redup">
            <span className="text-teks">{t.judul}.</span> {t.perhatikan}
          </p>
        )}
      </div>
      <PanelLangkah
        metode="id3"
        param={
          kasus.aktif
            ? { kasus: kasus.aktif.id }
            : mode === 'simulator' && prediksi.data
              ? { pohon: 'kedalaman2', simpul: paramSimpul(prediksi.data.daun.id) }
              : { kasus: t?.id }
        }
        reset={kasus.aktif?.id ?? mode}
        className="mt-4"
      />
    </section>
  );
}

// ---------------------------------------------------------------- halaman
function Isi({ id3 }) {
  const [mode, setMode] = useState('telusur');
  const [input, setInputMentah] = useState(INPUT_AWAL);
  const [sorot, setSorot] = useState(null);
  const [gulir, setGulir] = useState(null); // { id, tengah, ke }

  const kasus = useKasusAktif(PATH, {
    isi: (k) => {
      if (k.terapkan.aturan) {
        const id = k.terapkan.aturan.map(([a, v]) => `${a}=${v}`).join('/');
        setSorot(id);
        setGulir((g) => ({ id: idDom(id), tengah: true, ke: (g?.ke ?? 0) + 1 }));
      } else {
        setSorot(null);
        setMode('telusur');
        setGulir((g) => ({ id: 'telusur', tengah: false, ke: (g?.ke ?? 0) + 1 }));
      }
    },
    target: () => null, // digulir sendiri di bawah, setelah kartu kasus selesai melebar
  });
  // Kartu kasus di atas daftar melebar (catatan "Yang perlu diperhatikan") sesaat setelah kasus diterapkan,
  // jadi posisi tujuan baru pasti setelah animasinya selesai.
  useEffect(() => {
    if (!gulir) return undefined;
    const t = setTimeout(() => gulirKeId(gulir.id, { tengah: gulir.tengah }), 380);
    return () => clearTimeout(t);
  }, [gulir]);
  const kasusT = (kasus.halaman?.kasus ?? []).filter((k) => k.terapkan.kode);

  return (
    <>
      <KartuKasus path={PATH} aktif={kasus.aktif} kustom={kasus.kustom} onTerapkan={kasus.terapkan} className="mt-3" />
      <DaftarAturan aturan={id3.evaluasiAturan} sorot={sorot} />
      {kasusT.length > 0 && (
        <Penelusur
          pohon={id3.pohon}
          kasusT={kasusT}
          kasus={kasus}
          mode={mode}
          setMode={(m) => {
            if (m !== mode) kasus.tandaiKustom();
            setMode(m);
          }}
          input={input}
          setInput={(v) => {
            kasus.tandaiKustom();
            setInputMentah(v);
          }}
        />
      )}
    </>
  );
}

export default function AturanTelusur() {
  const halaman = cariHalaman(PATH);
  const query = useId3();
  return (
    <>
      <KepalaHalaman halaman={halaman} pengantar={PENGANTAR[PATH]} />
      <CaraMembaca path={PATH} className="mt-8" />
      <Muat query={query} kerangka={<KerangkaIsi path={PATH} />}>
        {(id3) => <Isi id3={id3} />}
      </Muat>
      <LanjutLangkah path={PATH} />
    </>
  );
}
