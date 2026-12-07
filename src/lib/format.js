// Format tampilan gaya Indonesia (hanya memformat; tidak menghitung metode apa pun).

const cache = new Map();
function nf(min, max = min) {
  const kunci = `${min}-${max}`;
  if (!cache.has(kunci)) {
    cache.set(kunci, new Intl.NumberFormat('id-ID', { minimumFractionDigits: min, maximumFractionDigits: max }));
  }
  return cache.get(kunci);
}

const minus = (s) => s.replace('-', '−');

// 0.91955 → "0,9195"
export const angka = (x, desimal = 4) => (x == null || Number.isNaN(x) ? '–' : minus(nf(desimal).format(x)));
export const bulat = (x) => angka(x, 0);
// pecahan → persen: 0.7738 → "77,38%"
export const persen = (x, desimal = 2) => `${angka(x * 100, desimal)}%`;
// nilai yang sudah dalam persen: 45.03 → "45,03%"
export const persenLangsung = (x, desimal = 2) => `${angka(x, desimal)}%`;
export const rupiah = (x) => `Rp${nf(0).format(Math.round(x))}`;

// Rp1.500.000 → "Rp1,5 jt" (untuk sumbu grafik)
export function rupiahRingkas(x) {
  if (Math.abs(x) >= 1_000_000) return `Rp${minus(nf(0, 1).format(x / 1_000_000))} jt`;
  if (Math.abs(x) >= 1_000) return `Rp${minus(nf(0, 0).format(x / 1_000))} rb`;
  return `Rp${nf(0).format(x)}`;
}

// angka sangat kecil (skor Naive Bayes): 0.00249089 → "0,00249089"
export function signifikan(x, digit = 6) {
  const kunci = `s${digit}`;
  if (!cache.has(kunci)) cache.set(kunci, new Intl.NumberFormat('id-ID', { maximumSignificantDigits: digit }));
  return x == null || Number.isNaN(x) ? '–' : minus(cache.get(kunci).format(x));
}

export const tandaPlus = (x, desimal = 2) => (x > 0 ? `+${angka(x, desimal)}` : angka(x, desimal));
