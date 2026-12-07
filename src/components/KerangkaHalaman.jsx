// Skeleton tiap halaman, di satu tempat. Dipakai dua kali dengan ukuran yang sama persis:
//   1. saat kode halaman masih diunduh (Suspense, code splitting), dan
//   2. saat data API halaman itu masih dimuat (komponen Muat).
// Karena ukurannya identik dan kepala halaman langsung tampil, tidak ada layout shift.
import { cariHalaman } from '../halaman.js';
import { AngkaKpi, KepalaHalaman, PENGANTAR } from './Kerangka.jsx';
import { useRingkasan } from '../api/hooks.js';
import { Skeleton } from './Status.jsx';

export const JUDUL_BERANDA = 'Kalau kamu hanya boleh mengajukan satu pertanyaan untuk menebak pemenang, pertanyaan apa yang kamu pilih?';

export function KepalaBeranda() {
  const kpi = useRingkasan().data?.kpi;
  return (
    <header>
      <h1 className="max-w-[20ch] text-[2.2rem] leading-[1.06] font-bold tracking-[-0.025em] text-balance sm:text-[3rem] lg:text-[3.6rem]">
        {JUDUL_BERANDA}
      </h1>
      <p className="mt-6 max-w-[60ch] text-lg leading-relaxed text-redup">
        Ada <AngkaKpi nilai={kpi?.match} /> pertandingan FIFA Arena, game sepak bola online fiktif adaptasi EA FIFA Online 3. Kamu boleh
        mengajukan empat pertanyaan tentang sebuah pertandingan. Tebak dulu, lalu lihat pilihan ID3.
      </p>
    </header>
  );
}

// [kelas kolom, tinggi px] untuk grid 12 kolom di bawah kepala halaman.
const BLOK = {
  '/': [['', 300], ['', 96], ['', 260]],
  '/data': [['', 150], ['lg:col-span-4', 300], ['lg:col-span-4', 300], ['lg:col-span-4', 300], ['', 520], ['lg:col-span-7', 430], ['lg:col-span-5', 430]],
  '/entropy': [['', 620], ['', 520], ['lg:col-span-7', 380], ['lg:col-span-5', 380]],
  '/playground': [['lg:col-span-7', 640], ['lg:col-span-5', 520], ['', 500]],
  '/pohon': [['', 720], ['', 420], ['', 340]],
  '/aturan': [['lg:col-span-6', 260], ['lg:col-span-6', 260], ['', 640]],
  '/evaluasi': [['lg:col-span-8', 420], ['lg:col-span-4', 420], ['lg:col-span-7', 420], ['lg:col-span-5', 420]],
};

// Bagian isi (tanpa kepala halaman).
export function KerangkaIsi({ path }) {
  const blok = BLOK[path] ?? [['', 420]];
  return (
    <div className="mt-10 grid grid-cols-12 gap-4" aria-hidden="true">
      {blok.map(([kolom, tinggi], i) => (
        <Skeleton key={i} className={`col-span-12 ${kolom}`} style={{ height: tinggi }} />
      ))}
    </div>
  );
}

// Halaman utuh: kepala (teks statis) + skeleton isi. Untuk fallback Suspense.
export function KerangkaHalaman({ path }) {
  const halaman = cariHalaman(path);
  return (
    <div role="status" aria-label="Memuat halaman">
      {path === '/' ? <KepalaBeranda /> : halaman ? <KepalaHalaman halaman={halaman} pengantar={PENGANTAR[path]} /> : null}
      {halaman?.siap && <Skeleton className="mt-8 h-[46px]" />}
      {halaman?.siap && <KerangkaIsi path={path} />}
    </div>
  );
}
