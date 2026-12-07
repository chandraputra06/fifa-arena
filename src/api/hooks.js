import { QueryClient, useQuery, keepPreviousData } from '@tanstack/react-query';
import { ambilJson } from './klien.js';
import { cariHalaman } from '../halaman.js';

// Data CSV tidak berubah selama server jalan, jadi hasil boleh di-cache tanpa batas.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const useStatusApi = () =>
  useQuery({ queryKey: ['api'], queryFn: () => ambilJson('/api'), staleTime: 30_000, retry: false });

export const useRingkasan = () => useQuery({ queryKey: ['ringkasan'], queryFn: () => ambilJson('/api/ringkasan') });
export const useData = () => useQuery({ queryKey: ['data'], queryFn: () => ambilJson('/api/data') });
export const useId3 = () => useQuery({ queryKey: ['id3'], queryFn: () => ambilJson('/api/id3') });
export const useMini = () => useQuery({ queryKey: ['id3-mini'], queryFn: () => ambilJson('/api/id3/mini') });

// Parameter → query string; nilai null/undefined/kosong dilewati.
const qs = (param = {}) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(param)) {
    if (v === null || v === undefined || v === '') continue;
    p.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const teks = p.toString();
  return teks ? `?${teks}` : '';
};

// 12 kasus contoh ID3 (PRD_REVISI_ID3 bagian 5), lengkap dengan angka hasil dari server.
export const useKasus = () => useQuery({ queryKey: ['kasus'], queryFn: () => ambilJson('/api/kasus') });

// Kartu kasus satu halaman: teks kartu dari halaman.js, kasusnya dari API (disaring per path).
export const useKasusHalaman = (path) => {
  const query = useKasus();
  const info = cariHalaman(path)?.kasus;
  const halaman = query.data && info ? { ...info, path, kasus: query.data.kasus.filter((k) => k.path === path) } : null;
  return { ...query, halaman };
};

// Langkah perhitungan (rumus → substitusi → hasil) yang mengikuti simpul atau kasus aktif.
export const useLangkah = (metode, param, aktif = true) =>
  useQuery({
    queryKey: ['langkah', metode, param],
    queryFn: () => ambilJson(`/api/langkah/${metode}${qs(param)}`),
    placeholderData: keepPreviousData,
    enabled: aktif,
  });

// Pohon data asli yang tumbuh bertahap (halaman 05). pilihan: kedalaman1 | kedalaman2 | penuh.
const OPSI_BERTAHAP = { kedalaman1: { maks: 1, min: 20 }, kedalaman2: { maks: 2, min: 20 }, penuh: { maks: 'penuh', min: 0 } };
export const useBertahap = (pilihan) =>
  useQuery({
    queryKey: ['id3-bertahap', pilihan],
    queryFn: () => ambilJson(`/api/id3/bertahap${qs(OPSI_BERTAHAP[pilihan])}`),
    placeholderData: keepPreviousData,
  });
export const useKedalaman = () => useQuery({ queryKey: ['id3-kedalaman'], queryFn: () => ambilJson('/api/id3/kedalaman') });

// Playground: POST /api/id3/latih. Galat validasi (400) tidak dicoba ulang; hasil sebelumnya tetap tampil.
export const useLatihId3 = (body, aktif = true) =>
  useQuery({
    queryKey: ['id3-latih', body],
    queryFn: ({ signal }) =>
      ambilJson('/api/id3/latih', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      }),
    enabled: aktif && Boolean(body),
    placeholderData: keepPreviousData,
    retry: false,
  });

// Halaman 06: telusur pertandingan nyata, simulator prediksi. Halaman 07: galat.
export const useTelusur = (kode, idPemain) =>
  useQuery({
    queryKey: ['id3-telusur', kode, idPemain],
    queryFn: () => ambilJson(`/api/id3/telusur/${encodeURIComponent(kode)}/${idPemain}`),
    enabled: Boolean(kode && idPemain),
    placeholderData: keepPreviousData,
  });
export const usePrediksi = (input) =>
  useQuery({
    queryKey: ['id3-prediksi', input],
    queryFn: () =>
      ambilJson('/api/id3/prediksi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) }),
    placeholderData: keepPreviousData,
    retry: false,
  });
export const useGalat = () => useQuery({ queryKey: ['id3-galat'], queryFn: () => ambilJson('/api/id3/galat') });
