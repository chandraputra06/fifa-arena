// Glosarium istilah ID3 dengan bahasa sederhana (PRD_REVISI_ID3 bagian 4, ±20 istilah).
// Teks penjelasan saja (tidak ada angka hasil perhitungan), jadi aman disimpan di frontend.
// Dipakai panel Glosarium, palette ⌘K, dan <Istilah>.

export const KELOMPOK = ['Data', 'Pohon ID3', 'Evaluasi'];

export const ISTILAH = [
  // ---------- data ----------
  { id: 'fitur', istilah: 'Fitur', kelompok: 'Data', arti: 'Pertanyaan yang boleh diajukan tentang sebuah pertandingan, misalnya "skuadmu lebih mahal?" atau "tembakan tepat sasaranmu lebih banyak?". Di sini ada empat fitur.' },
  { id: 'label', istilah: 'Label (kelas)', kelompok: 'Data', arti: 'Jawaban yang ingin ditebak: MENANG atau TIDAK. SERI dan KALAH sama-sama dihitung TIDAK.' },
  { id: 'diskretisasi', istilah: 'Diskretisasi', kelompok: 'Data', arti: 'Mengubah angka menjadi kategori, misalnya penguasaan bola 58% menjadi DOMINAN. ID3 hanya bisa bekerja dengan kategori.' },
  { id: 'data-latih', istilah: 'Data latih', kelompok: 'Data', arti: 'Pertandingan September–Oktober. Dari sinilah ID3 belajar dan membangun pohonnya.' },
  { id: 'data-uji', istilah: 'Data uji', kelompok: 'Data', arti: 'Pertandingan November yang tidak pernah dilihat ID3 saat belajar. Dipakai untuk menilai seberapa baik pohonnya menebak. Seperti ujian dengan soal baru.' },

  // ---------- pohon ----------
  { id: 'entropy', istilah: 'Entropy', simbol: 'H', kelompok: 'Pohon ID3', arti: 'Ukuran kebingungan, dari 0 sampai 1. Entropy 0 berarti hasilnya pasti (keranjang berisi satu warna saja). Entropy 1 berarti 50:50 seperti lempar koin.' },
  { id: 'gain', istilah: 'Information gain', kelompok: 'Pohon ID3', arti: 'Berapa banyak kebingungan yang hilang setelah sebuah pertanyaan diajukan: entropy sebelum bertanya dikurangi rata-rata entropy sesudahnya. ID3 selalu memilih gain terbesar.' },
  { id: 'akar', istilah: 'Simpul akar', kelompok: 'Pohon ID3', arti: 'Pertanyaan pertama di pohon, yaitu pertanyaan dengan gain terbesar di seluruh data latih.' },
  { id: 'cabang', istilah: 'Cabang', kelompok: 'Pohon ID3', arti: 'Satu kemungkinan jawaban dari sebuah pertanyaan. Pertanyaan tembakan tepat sasaran punya tiga cabang: LEBIH, SAMA, dan KURANG.' },
  { id: 'daun', istilah: 'Daun', kelompok: 'Pohon ID3', arti: 'Ujung pohon yang tidak bertanya lagi dan langsung memberi tebakan: MENANG atau TIDAK.' },
  { id: 'kedalaman', istilah: 'Kedalaman', kelompok: 'Pohon ID3', arti: 'Banyak pertanyaan dari akar sampai daun. Pohon kedalaman 2 paling banyak menanyakan dua hal.' },
  { id: 'murni', istilah: 'Murni', kelompok: 'Pohon ID3', arti: 'Simpul yang semua barisnya satu kelas (entropy 0). Simpul murni tidak perlu ditanya lagi, jadi langsung menjadi daun.' },
  { id: 'kelas-mayoritas', istilah: 'Kelas mayoritas', kelompok: 'Pohon ID3', arti: 'Kelas yang paling banyak di sebuah simpul. Daun menebak kelas ini. Kalau jumlahnya sama, dipilih MENANG.' },
  { id: 'pre-pruning', istilah: 'Pre-pruning', kelompok: 'Pohon ID3', arti: 'Menghentikan pertumbuhan pohon lebih awal, misalnya dengan batas kedalaman 2 atau minimal 20 baris per simpul, supaya pohon tidak menghafal data latih.' },

  // ---------- evaluasi ----------
  { id: 'confusion-matrix', istilah: 'Confusion matrix', kelompok: 'Evaluasi', arti: 'Tabel 2×2 tebakan benar dan salah: TP (tebak menang, benar menang), TN (tebak tidak, benar tidak), FP (tebak menang, ternyata tidak), FN (tebak tidak, ternyata menang).' },
  { id: 'akurasi', istilah: 'Akurasi', kelompok: 'Evaluasi', arti: 'Bagian tebakan yang benar dari semua tebakan: (TP + TN) dibagi semua data.' },
  { id: 'presisi', istilah: 'Presisi', kelompok: 'Evaluasi', arti: 'Dari semua yang ditebak MENANG, berapa bagian yang benar-benar menang.' },
  { id: 'recall', istilah: 'Recall', kelompok: 'Evaluasi', arti: 'Dari semua yang benar-benar menang, berapa bagian yang berhasil ditebak MENANG.' },
  { id: 'f1', istilah: 'F1-score', kelompok: 'Evaluasi', arti: 'Gabungan presisi dan recall dalam satu angka (rata-rata harmonik). Tinggi hanya bila keduanya tinggi.' },
  { id: 'overfitting', istilah: 'Overfitting', kelompok: 'Evaluasi', arti: 'Pohon terlalu menghafal data latih: akurasi latih terus naik, tetapi akurasi pada data baru tidak ikut naik.' },
];

export const cariIstilah = (id) => ISTILAH.find((i) => i.id === id);
