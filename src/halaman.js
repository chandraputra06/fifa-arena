// Tujuh halaman yang membentuk satu perjalanan belajar ID3 (PRD_REVISI_ID3 bagian 4).
// Dipakai sidebar, topbar (progress perjalanan), router, judul tab, palette ⌘K, dan tombol
// "Lanjut ke langkah berikutnya". Teks di sini hanya penjelasan; semua angka datang dari API.
//   siap: halaman sudah dibuat (kini ketujuhnya). Bila false, menu menampilkan "sedang disiapkan".
//   kasus: judul, konteks, dan petunjuk kartu "Coba kasus ini" (kasusnya sendiri dari GET /api/kasus).

export const HALAMAN = [
  {
    path: '/',
    nomor: '01',
    nama: 'Beranda',
    ringkas: 'Satu pertanyaan untuk menebak pemenang',
    kataKunci: 'beranda kuis tebak pertanyaan terbaik ringkasan',
    siap: true,
  },
  {
    path: '/data',
    nomor: '02',
    nama: 'Kasus & Data',
    ringkas: 'Dari pertandingan menjadi baris data',
    kataKunci: 'dataset match insight diskretisasi kategori fitur label slider latih uji',
    judul: 'Bagaimana sebuah pertandingan diubah menjadi empat pertanyaan?',
    siap: true,
  },
  {
    path: '/entropy',
    nomor: '03',
    nama: 'Entropy & Gain',
    ringkas: 'Kebingungan dan informasi pada 12 baris',
    kataKunci: 'contoh mini entropy information gain keranjang bola',
    judul: 'Pertanyaan mana yang paling mengurangi kebingungan?',
    siap: true,
    kasus: {
      judul: 'Coba kasus ini',
      konteks: 'Dua pertanyaan diajukan pada 12 baris contoh yang sama. Hasilnya bertolak belakang.',
      petunjuk: 'Bandingkan M1 dan M2. Pertanyaan yang baik membuat setiap keranjang tinggal satu warna.',
    },
  },
  {
    path: '/playground',
    nomor: '04',
    nama: 'Playground ID3',
    ringkas: 'Ubah datanya, lihat pohonnya berubah',
    kataKunci: 'playground ubah data pay to win latih sendiri',
    judul: 'Apa yang terjadi kalau datanya kamu ubah sendiri?',
    siap: true,
    kasus: {
      judul: 'Coba kasus ini',
      konteks: 'Data contoh diubah supaya skuad termahal selalu menang. Apakah ID3 ikut berubah pikiran?',
      petunjuk: 'Setelah diterapkan, coba ubah satu sel sendiri. Lalu lihat akar pohonnya (pertanyaan pertama).',
    },
  },
  {
    path: '/pohon',
    nomor: '05',
    nama: 'Pohon dari Data Asli',
    ringkas: 'Pohon dari seluruh data latih, tumbuh bertahap',
    kataKunci: 'pohon keputusan tumbuh bertahap react flow kedalaman',
    judul: 'Bagaimana ID3 membangun pohon dari seluruh data latih?',
    siap: true,
    kasus: {
      judul: 'Coba kasus ini',
      konteks: 'Tiga titik penting di pohon data asli: akarnya, cabang yang masih tercampur, dan batas kedalaman (berapa kali boleh bertanya).',
      petunjuk: 'D1 dan D2 membawa pohon ke saat ID3 memilih pertanyaan. D3 membandingkan kedalaman 1 dan 2.',
    },
  },
  {
    path: '/aturan',
    nomor: '06',
    nama: 'Aturan & Telusur',
    ringkas: 'Aturan jika–maka dan pertandingan nyata',
    kataKunci: 'aturan jika maka telusur pertandingan simulator prediksi',
    judul: 'Aturan apa yang dihasilkan, dan bagaimana dipakai menebak?',
    siap: true,
    kasus: {
      judul: 'Coba kasus ini',
      konteks: 'Dua aturan yang tingkat yakinnya paling jauh berbeda. Lalu empat pertandingan nyata November yang ditelusuri di pohon.',
      petunjuk: 'R1 dan R2 menyorot aturannya. T1 sampai T4 menyalakan jalur pertandingannya. T3 dan T4 adalah tebakan yang salah.',
    },
  },
  {
    path: '/evaluasi',
    nomor: '07',
    nama: 'Evaluasi & Insight',
    ringkas: 'Akurasi, galat, dan artinya',
    kataKunci: 'evaluasi confusion matrix akurasi overfitting kurva kedalaman galat insight',
    judul: 'Seberapa akurat, kapan salah, dan apa artinya untuk FIFA Arena?',
    siap: true,
  },
];

export const cariHalaman = (pathname) => HALAMAN.find((h) => h.path === pathname);

// Halaman berikutnya di perjalanan (null untuk halaman terakhir).
export function halamanBerikutnya(pathname) {
  const i = HALAMAN.findIndex((h) => h.path === pathname);
  return i >= 0 && i < HALAMAN.length - 1 ? HALAMAN[i + 1] : null;
}
