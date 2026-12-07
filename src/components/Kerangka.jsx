// Kepala halaman perjalanan: nomor langkah, pertanyaan halaman (h1), dan kalimat pengantar.
// Judul dari halaman.js langsung tampil; angka di kalimat pengantar diambil dari GET /api/ringkasan.
import { useRingkasan } from '../api/hooks.js';
import { bulat } from '../lib/format.js';

// Angka KPI di dalam kalimat. Selama data belum datang: blok sebesar angka (tanpa layout shift).
export function AngkaKpi({ nilai }) {
  if (nilai == null) {
    return <span className="inline-block h-[0.9em] w-[3ch] animate-pulse rounded bg-teks/10 align-[-0.05em]" aria-label="memuat" />;
  }
  return <>{bulat(nilai)}</>;
}

// pengantar: teks, atau fungsi (kpi) => isi bila kalimatnya memuat angka dari API.
export function KepalaHalaman({ halaman, pengantar }) {
  const kpi = useRingkasan().data?.kpi;
  const isi = typeof pengantar === 'function' ? pengantar(kpi) : pengantar;
  return (
    <header>
      <p className="text-sm text-redup">
        <span className="angka text-aksen">{halaman.nomor}</span>
        <span className="ml-2">{halaman.nama}</span>
      </p>
      <h1 className="mt-3 max-w-[22ch] text-[2rem] leading-[1.1] font-semibold tracking-tight text-balance sm:text-[2.5rem] lg:text-[2.85rem]">
        {halaman.judul}
      </h1>
      {isi && <p className="mt-5 max-w-[62ch] text-lg leading-relaxed text-redup">{isi}</p>}
    </header>
  );
}

// Kalimat pengantar per halaman (dipakai halaman dan skeleton-nya, supaya tingginya sama).
export const PENGANTAR = {
  '/data':
    'FIFA Arena ingin membuat fitur Match Insight: setelah bertanding, pemain mendapat penjelasan singkat kenapa ia menang atau kalah. '
    + 'Supaya ID3 bisa belajar, setiap pertandingan diringkas menjadi empat jawaban pendek, seperti kartu tebak-tebakan.',
  '/entropy': (kpi) => (
    <>
      Sebelum masuk ke <AngkaKpi nilai={kpi?.latih} /> baris data latih (bahan belajar ID3), kita mulai dari 12 baris saja. Bayangkan 12
      bola dalam satu keranjang: hijau untuk yang menang, abu untuk yang tidak. Pertanyaan yang baik memisahkan warnanya.
    </>
  ),
  '/playground':
    'Sekarang kamu yang memegang datanya. Ubah sel mana pun di tabel 12 baris, tambah atau hapus baris. '
    + 'Lalu lihat: apakah ID3 berubah pikiran? Server melatih ulang pohonnya setiap kali data berubah.',
  '/pohon': (kpi) => (
    <>
      Caranya sama seperti contoh mini, tetapi kini pada <AngkaKpi nilai={kpi?.latih} /> baris data latih September–Oktober. ID3 bekerja
      dari satu simpul (titik pertanyaan) ke simpul berikutnya: periksa, hitung gain, pilih pertanyaan, bagi ke cabang. Lalu ulangi
      sampai harus berhenti.
    </>
  ),
  '/aturan':
    'Setiap daun (ujung pohon) adalah satu aturan jika–maka. Di sini aturannya dibaca dengan bahasa sehari-hari. '
    + 'Lalu aturan itu dipakai menebak pertandingan November yang belum pernah dilihat ID3.',
  '/evaluasi': (kpi) => (
    <>
      Ini ujiannya. Pohon menebak <AngkaKpi nilai={kpi?.uji} /> baris data November yang belum pernah ia lihat. Seberapa sering benar,
      kapan salah, dan apa artinya bagi FIFA Arena?
    </>
  ),
};
