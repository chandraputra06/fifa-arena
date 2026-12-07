// Skeleton saat memuat dan pesan galat yang ramah. Ukuran skeleton sama dengan kontennya
// supaya tidak ada layout shift.
import { RotateCw } from 'lucide-react';

export function Skeleton({ className = '', style }) {
  return <div className={`animate-pulse rounded-lg bg-teks/[0.07] ${className}`} style={style} aria-hidden="true" />;
}

export function PesanGalat({ galat, onCobaLagi, className = '' }) {
  return (
    <div role="alert" className={`rounded-xl border border-kalah/40 bg-kalah/[0.06] p-6 ${className}`}>
      <p className="font-medium">Data belum bisa dimuat.</p>
      <p className="mt-1 text-sm text-redup">{galat?.message}</p>
      {onCobaLagi && (
        <button
          type="button"
          onClick={() => onCobaLagi()}
          className="mt-4 inline-flex h-9 items-center gap-2 rounded-md border border-garis px-3 text-sm hover:bg-teks/5"
        >
          <RotateCw className="size-4" aria-hidden="true" /> Coba lagi
        </button>
      )}
    </div>
  );
}

// Membungkus hasil useQuery: skeleton → galat → isi.
export function Muat({ query, kerangka, children }) {
  if (query.isPending) return kerangka;
  if (query.isError) return <PesanGalat galat={query.error} onCobaLagi={query.refetch} />;
  return children(query.data);
}

// Beberapa useQuery sekaligus untuk <Muat>: memuat bila salah satu memuat; data = array sesuai urutan.
export function gabungQuery(...daftar) {
  const galat = daftar.find((q) => q.isError);
  return {
    isPending: daftar.some((q) => q.isPending),
    isError: Boolean(galat),
    error: galat?.error,
    refetch: () => daftar.forEach((q) => q.isError && q.refetch()),
    data: daftar.map((q) => q.data),
  };
}
