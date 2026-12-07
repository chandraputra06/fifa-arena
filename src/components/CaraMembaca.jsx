// Kotak "Cara membaca halaman ini": penjelasan singkat untuk orang awam, bisa dilipat.
// Status buka/tutup diingat per halaman (localStorage). Teksnya hanya penjelasan cara membaca
// tampilan; semua angka tetap dari API.
import { AnimatePresence, motion } from 'motion/react';
import { BookOpenText, ChevronDown } from 'lucide-react';
import { useUi } from '../store/ui.js';
import { Istilah } from './Glosarium.jsx';

// Gaya teks: kalimat pendek, bahasa sehari-hari. Istilah teknis diberi arti singkat dalam kurung saat pertama muncul.
const PANDUAN = {
  '/': [
    ['Kuis', <>Pilih satu dari empat pertanyaan. Setelah itu muncul batang <Istilah id="gain">gain</Istilah> (berapa banyak kebingungan yang hilang) untuk keempatnya. Makin panjang, makin berguna pertanyaannya.</>],
    ['Batang lime', <>Pertanyaan pilihan ID3, yaitu yang gain-nya terbesar. Tanda &ldquo;pilihanmu&rdquo; menunjukkan letak tebakanmu.</>],
    ['Angka di bawah', <>Ukuran data: berapa pertandingan, berapa baris, dan berapa yang dipakai sebagai <Istilah id="data-latih">data latih</Istilah> (bahan belajar) dan <Istilah id="data-uji">data uji</Istilah> (bahan ujian).</>],
    ['Peta perjalanan', <>Tujuh langkah, dari pertanyaan ini sampai evaluasi. Ikuti berurutan, atau lompat lewat menu.</>],
  ],
  '/data': [
    ['Pengubah mentah → kategori', <>Geser slider. Lihat kapan angka mentah berganti kelompok. Ini disebut <Istilah id="diskretisasi">diskretisasi</Istilah> (mengubah angka menjadi kategori). Garis tegak adalah batasnya.</>],
    ['Tabel 10 baris', <>Contoh baris <Istilah id="data-latih">data latih</Istilah> (bahan belajar ID3). Kiri: angka mentah. Kanan: kategori yang dipakai ID3.</>],
    ['Distribusi', <>Panjang batang = banyak baris. Hijau menang, abu tidak. Cari fitur yang warnanya paling terpisah.</>],
    ['Garis waktu', <>ID3 belajar dari September–Oktober, lalu diuji pada November. Seperti murid yang belajar dari soal lama, lalu ujian dengan soal baru.</>],
  ],
  '/entropy': [
    ['Bola', <>Satu bola = satu baris contoh. Hijau berarti MENANG, abu berarti TIDAK. Nomornya sama dengan nomor baris di tabel.</>],
    ['Keranjang', <>Setiap jawaban punya keranjang sendiri. Makin tercampur warnanya, makin tinggi <Istilah id="entropy">entropy</Istilah>-nya (tingkat kebingungan).</>],
    ['Gain', <>Kebingungan awal dikurangi sisa kebingungan di keranjang-keranjang (keranjang besar dihitung lebih berat). Selisihnya disebut <Istilah id="gain">gain</Istilah> (kebingungan yang hilang).</>],
    ['Kurva H(p)', <>Geser p, yaitu bagian bola hijau di keranjang. Entropy paling tinggi (1) saat hijau dan abu sama banyak, seperti lempar koin.</>],
  ],
  '/playground': [
    ['Tabel', <>Setiap sel adalah dropdown. Ubah satu sel, dan sesaat kemudian server melatih ulang pohonnya. Titik kecil menandai sel yang sudah berbeda dari contoh.</>],
    ['Preset', <>Dunia pay-to-win (kasus P1): skuad termahal selalu menang. Semua seri: tidak ada yang menang. Reset: kembali ke 12 baris contoh.</>],
    ['Pengaturan', <>Maks <Istilah id="kedalaman">kedalaman</Istilah> (berapa kali pohon boleh bertanya berturut-turut). Min sampel: simpul dengan baris terlalu sedikit tidak ditanya lagi.</>],
    ['Hasil', <>Batang lime adalah pertanyaan pertama pilihan ID3, disebut <Istilah id="akar">akar</Istilah>. Urutan batang ikut bergeser saat <Istilah id="gain">gain</Istilah> (kebingungan yang hilang) berubah.</>],
  ],
  '/pohon': [
    ['Tombol', <>Putar: pohon tumbuh sendiri. Langkah: maju satu per satu. Ulang: kembali ke awal. Geser garis waktu untuk lompat ke langkah mana pun.</>],
    ['Simpul', <>Simpul adalah titik tempat ID3 bertanya. Bingkai lime: simpul yang sedang dikerjakan. Bingkai putus-putus: sudah dibuat, belum diperiksa.</>],
    ['Panel kanan', <>Menjelaskan langkah sekarang: isi simpul, <Istilah id="entropy">entropy</Istilah> (tingkat kebingungan), tabel <Istilah id="gain">gain</Istilah> (kebingungan yang hilang), atau alasan berhenti. Klik simpul mana pun untuk melihat rinciannya.</>],
    ['Kedalaman', <>Kedalaman 1, 2 (dipakai), dan penuh. Bandingkan akurasinya di tabel bawah. Lebih dalam belum tentu lebih baik, karena pohon bisa mulai menghafal (<Istilah id="overfitting">overfitting</Istilah>).</>],
  ],
  '/aturan': [
    ['Kartu aturan', <>Syarat di kiri, tebakan di kanan. Garis oranye: seberapa yakin aturan itu di <Istilah id="data-latih">data latih</Istilah> (bahan belajar). Garis biru: seberapa sering benar di <Istilah id="data-uji">data uji</Istilah> (bahan ujian).</>],
    ['Telusur', <>Pilih T1 sampai T4. Simpul di jalur pertandingan itu menyala satu per satu, dari akar sampai <Istilah id="daun">daun</Istilah> (ujung pohon yang berisi tebakan).</>],
    ['Kartu balik', <>Setelah jalur sampai di daun, klik kartu tebakan untuk membaliknya. Di baliknya ada skor asli.</>],
    ['Simulator', <>Jawab empat pertanyaan sendiri. Pertanyaan yang tidak ada di jalur ditandai &ldquo;diabaikan&rdquo;. Mengubahnya tidak mengubah tebakan.</>],
  ],
  '/evaluasi': [
    ['Matriks', <>Baris: hasil asli. Kolom: tebakan. Klik sel mana pun di <Istilah id="confusion-matrix">confusion matrix</Istilah> (tabel tebakan benar dan salah) untuk melihat pertandingannya.</>],
    ['Kurva', <>Garis oranye: nilai latihan (akurasi latih). Garis biru: nilai ujian (akurasi uji). Area abu di antaranya adalah celah. Makin lebar, makin pohon menghafal (<Istilah id="overfitting">overfitting</Istilah>).</>],
    ['Galat', <>Pita menunjukkan hasil asli dari tebakan yang salah: berapa yang sebenarnya SERI, KALAH, atau MENANG.</>],
    ['Tabel & PNG', <>Setiap grafik punya tombol Tabel (angka yang sama dalam bentuk tabel) dan Unduh PNG versi terang untuk laporan.</>],
  ],
};

export function CaraMembaca({ path, className = '' }) {
  const terbuka = useUi((s) => Boolean(s.caraMembacaTerbuka[path]));
  const setTerbuka = useUi((s) => s.setCaraMembacaTerbuka);
  const isi = PANDUAN[path];
  if (!isi) return null;
  const idIsi = `cara-membaca-${path.replace(/\W/g, '') || 'beranda'}`;

  return (
    <section data-tur="cara-membaca" aria-label="Cara membaca halaman ini" className={`rounded-xl border border-dashed border-garis ${className}`}>
      <button
        type="button"
        onClick={() => setTerbuka(path, !terbuka)}
        aria-expanded={terbuka}
        aria-controls={idIsi}
        className="flex w-full items-center gap-3 rounded-xl px-5 py-3 text-left text-sm hover:bg-teks/[0.03]"
      >
        <BookOpenText className="size-4 shrink-0 text-aksen" aria-hidden="true" />
        <span className="font-medium">Cara membaca halaman ini</span>
        <span className="hidden text-redup sm:inline">{terbuka ? '' : 'untuk yang baru pertama kali'}</span>
        <ChevronDown className={`ml-auto size-4 text-redup transition-transform duration-200 ${terbuka ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {terbuka && (
          <motion.div
            id={idIsi}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <dl className="grid gap-x-8 gap-y-4 px-5 pt-1 pb-5 md:grid-cols-2">
              {isi.map(([judul, teks]) => (
                <div key={judul} className="min-w-0">
                  <dt className="text-sm font-medium">{judul}</dt>
                  <dd className="mt-0.5 text-sm leading-relaxed text-redup">{teks}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
