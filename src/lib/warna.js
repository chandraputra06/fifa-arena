// Palet grafik per tema. Ramp kategori F2P → LOW → SULTAN bersifat ORDINAL (urutan uang),
// jadi satu hue lime dengan kecerahan bertingkat. Divalidasi dengan validate_palette.js --ordinal
// (gelap: surface #1C241F; cetak: surface #FFFFFF) → semua cek PASS.

export const PALET = {
  gelap: {
    permukaan: '#1c241f',
    teks: '#f5f7f5',
    teksRedup: '#8c9a90',
    grid: '#2c3630',
    sumbu: '#3a463f',
    kategori: { F2P: '#5e7d2a', LOW: '#8dba2f', SULTAN: '#c8f56a' },
    garisRegresi: '#f5f7f5',
    positif: '#b6f23d',
    negatif: '#f24e4e',
    netral: '#2a332d',
    isiMenang: '#b6f23d',
    garisAktual: '#8c9a90', // konteks (abu), model disorot lime
    garisModel: '#b6f23d',
    // dua seri latih vs uji (validate_palette.js, surface #1c241f: semua PASS)
    seriLatih: '#e76624',
    seriUji: '#338ced',
    celah: '#8c9a90',
  },
  cetak: {
    permukaan: '#ffffff',
    teks: '#10251b',
    teksRedup: '#536258',
    grid: '#e6ebe7',
    sumbu: '#c9d1cb',
    kategori: { F2P: '#8ab833', LOW: '#5a8a1a', SULTAN: '#2f5a0a' },
    garisRegresi: '#10251b',
    positif: '#8fcf26',
    negatif: '#e5484d',
    netral: '#eef1ef',
    isiMenang: '#5a8a1a',
    garisAktual: '#7d8a82',
    garisModel: '#5a8a1a',
    // oranye 2,88:1 di atas putih → label langsung di ujung garis + tampilan tabel
    seriLatih: '#f47230',
    seriUji: '#257de0',
    celah: '#7d8a82',
  },
};

export const URUTAN_KATEGORI = ['F2P', 'LOW', 'SULTAN'];
// Bentuk berbeda per kategori = enkode kedua (tetap terbaca tanpa warna / saat dicetak hitam-putih).
export const BENTUK_KATEGORI = { F2P: 'circle', LOW: 'diamond', SULTAN: 'triangle' };

// ---------- campuran warna di ruang OKLab (untuk skala diverging heatmap) ----------
const keLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const keSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function hexKeOklab(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => keLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabKeHex([L, A, B]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.round(Math.min(1, Math.max(0, keSrgb(v))) * 255));
  return `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function campur(hexA, hexB, t) {
  const a = hexKeOklab(hexA), b = hexKeOklab(hexB);
  return oklabKeHex(a.map((v, i) => v + (b[i] - v) * t));
}

// Luminans relatif (WCAG) → pilih teks gelap atau terang di atas sebuah isian.
export function luminans(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => keLinear(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const teksDiAtas = (hex) => (luminans(hex) > 0.28 ? '#10251b' : '#f5f7f5');

// Skala diverging: r = −1 (merah) … 0 (netral abu) … +1 (lime). Kuat |r| → isian lebih jenuh.
export function warnaKorelasi(r, palet) {
  const kutub = r >= 0 ? palet.positif : palet.negatif;
  return campur(palet.netral, kutub, Math.min(1, Math.abs(r)));
}
