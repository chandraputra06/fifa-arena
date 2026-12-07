// Kasus aktif di sebuah halaman: tombol "Terapkan", sinkron dengan URL ?kasus=, toast, dan gulir.
//   terapkan(kasus) → halaman mengisi inputnya sendiri (fungsi `isi` dari halaman)
//   tandaiKustom()  → dipanggil halaman saat pengguna mengubah input secara manual
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { useKasusHalaman } from '../api/hooks.js';
import { gulirKeId } from './useLenis.js';

// isi(kasus): ubah state halaman. target(kasus): id elemen hasil yang digulir setelah diterapkan.
export function useKasusAktif(path, { isi, target }) {
  const { halaman, isPending } = useKasusHalaman(path);
  const [params, setParams] = useSearchParams();
  const [aktifId, setAktifId] = useState(null);
  const [kustom, setKustom] = useState(false);
  const fungsi = useRef({ isi, target });
  fungsi.current = { isi, target };
  const terakhirDariUrl = useRef(null); // id kasus di URL yang sudah diterapkan

  const terapkan = useCallback(
    (kasus, { dariUrl = false } = {}) => {
      fungsi.current.isi(kasus);
      setAktifId(kasus.id);
      setKustom(false);
      terakhirDariUrl.current = kasus.id;
      if (!dariUrl) {
        setParams(
          (p) => {
            p.set('kasus', kasus.id);
            return p;
          },
          { replace: true, preventScrollReset: true },
        );
      }
      toast.success(`Kasus ${kasus.id} diterapkan`, { description: kasus.judul });
      const id = fungsi.current.target?.(kasus);
      if (id) gulirKeId(id);
    },
    [setParams],
  );

  // ?kasus=M1 di URL (tautan langsung, palette ⌘K)
  const dariUrl = params.get('kasus');
  useEffect(() => {
    if (!dariUrl) {
      // URL sudah bersih: kasus yang sama boleh diterapkan lagi lewat tautan berikutnya
      terakhirDariUrl.current = null;
      return;
    }
    if (!halaman || terakhirDariUrl.current === dariUrl.toUpperCase()) return;
    const kasus = halaman.kasus.find((k) => k.id === dariUrl.toUpperCase());
    if (kasus) terapkan(kasus, { dariUrl: true });
    else {
      terakhirDariUrl.current = dariUrl.toUpperCase();
      toast.error(`Kasus ${dariUrl} tidak ada di halaman ini`, {
        description: `Pilih salah satu: ${halaman.kasus.map((k) => k.id).join(', ')}.`,
      });
    }
  }, [dariUrl, halaman, terapkan]);

  const aktifRef = useRef(null);
  aktifRef.current = aktifId;
  const tandaiKustom = useCallback(() => {
    if (!aktifRef.current) return;
    aktifRef.current = null;
    setAktifId(null);
    setKustom(true);
    // terakhirDariUrl sengaja tidak dikosongkan di sini: ?kasus= baru hilang dari URL di render
    // berikutnya, dan efek di atas tidak boleh menerapkan ulang kasusnya di antara keduanya.
    setParams(
      (p) => {
        p.delete('kasus');
        return p;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [setParams]);

  return {
    halaman,
    memuat: isPending,
    aktif: halaman?.kasus.find((k) => k.id === aktifId) ?? null,
    kustom,
    terapkan,
    tandaiKustom,
  };
}
