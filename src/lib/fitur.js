// Kamus tampilan untuk empat fitur (definisi dari PRD bagian 4).
// Hanya label, pertanyaan, dan urutan baca; nilai yang sah dan semua angka tetap dari API.

export const URUTAN_FITUR = ['keunggulan_rating', 'penguasaan_bola', 'tepat_sasaran', 'mode'];

export const FITUR_INFO = {
  keunggulan_rating: {
    label: 'Keunggulan rating',
    pertanyaan: 'Skuadmu lebih mahal?',
    jawaban: 'UNGGUL, SETARA, atau KALAH dari rating skuad lawan',
    urutan: ['KALAH', 'SETARA', 'UNGGUL'],
  },
  penguasaan_bola: {
    label: 'Penguasaan bola',
    pertanyaan: 'Kamu menguasai bola?',
    jawaban: 'DOMINAN, IMBANG, atau TERTEKAN',
    urutan: ['TERTEKAN', 'IMBANG', 'DOMINAN'],
  },
  tepat_sasaran: {
    label: 'Tembakan tepat sasaran',
    pertanyaan: 'Tembakan tepat sasaranmu lebih banyak?',
    jawaban: 'LEBIH, SAMA, atau KURANG dari lawan',
    urutan: ['KURANG', 'SAMA', 'LEBIH'],
  },
  mode: {
    label: 'Mode',
    pertanyaan: 'Mode apa?',
    jawaban: 'RANKED, FRIENDLY, atau TURNAMEN',
    urutan: ['FRIENDLY', 'RANKED', 'TURNAMEN'],
  },
};

// Urutkan nilai dari API mengikuti urutan baca (rendah → tinggi); nilai asing ditaruh di akhir.
export function urutkanNilai(fitur, daftar, ambil = (x) => x) {
  const urutan = FITUR_INFO[fitur]?.urutan ?? [];
  const posisi = (v) => (urutan.includes(ambil(v)) ? urutan.indexOf(ambil(v)) : urutan.length);
  return [...daftar].sort((a, b) => posisi(a) - posisi(b));
}

// Penjelasan kode alasan daun dari backend (kodeAlasan).
export const ALASAN_BERHENTI = {
  murni: 'Semua baris di simpul ini satu kelas.',
  atribut_habis: 'Tidak ada pertanyaan tersisa.',
  kedalaman_maks: 'Batas kedalaman tercapai.',
  sampel_kurang: 'Baris di simpul ini terlalu sedikit.',
  kosong: 'Tidak ada baris dengan jawaban ini, jadi tebakannya ikut kelas terbanyak di simpul induk.',
};
