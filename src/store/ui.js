// State UI kecil. Yang disimpan di localStorage: Mode Cetak, status lipat kartu kasus dan kotak
// "Cara membaca" per halaman, dan apakah tur pertama sudah selesai/dilewati.
// Palette, glosarium, dan tur yang sedang tampil tidak disimpan.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useUi = create(
  persist(
    (set) => ({
      modeCetak: false,
      setModeCetak: (nilai) => set({ modeCetak: nilai }),
      paletTerbuka: false,
      setPaletTerbuka: (nilai) => set({ paletTerbuka: nilai }),

      // kartu "Coba kasus ini": { [path]: true } bila dilipat
      kasusTerlipat: {},
      setKasusTerlipat: (path, nilai) => set((s) => ({ kasusTerlipat: { ...s.kasusTerlipat, [path]: nilai } })),
      // kotak "Cara membaca halaman ini": { [path]: true } bila dibuka
      caraMembacaTerbuka: {},
      setCaraMembacaTerbuka: (path, nilai) => set((s) => ({ caraMembacaTerbuka: { ...s.caraMembacaTerbuka, [path]: nilai } })),

      // tur singkat kunjungan pertama
      turSelesai: false,
      turAktif: false,
      mulaiTur: () => set({ turAktif: true, paletTerbuka: false, glosarium: { terbuka: false, fokus: null } }),
      akhiriTur: () => set({ turAktif: false, turSelesai: true }),

      // kecepatan animasi pohon tumbuh (halaman 05): 0.5, 1, atau 2; diingat untuk presentasi
      kecepatanPohon: 1,
      setKecepatanPohon: (kecepatanPohon) => set({ kecepatanPohon }),

      // glosarium: fokus = id istilah yang langsung digulir dan disorot
      glosarium: { terbuka: false, fokus: null },
      bukaGlosarium: (fokus = null) => set({ glosarium: { terbuka: true, fokus }, paletTerbuka: false }),
      tutupGlosarium: () => set({ glosarium: { terbuka: false, fokus: null } }),
    }),
    {
      name: 'fifa-arena-ui',
      version: 1,
      partialize: (s) => ({
        modeCetak: s.modeCetak,
        kasusTerlipat: s.kasusTerlipat,
        caraMembacaTerbuka: s.caraMembacaTerbuka,
        turSelesai: s.turSelesai,
        kecepatanPohon: s.kecepatanPohon,
      }),
    },
  ),
);
