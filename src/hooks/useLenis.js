// Smooth scroll Lenis; tidak dinyalakan bila pengguna memilih reduced motion.
import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

let lenis = null;

export function useLenis(aktif) {
  useEffect(() => {
    if (!aktif) return undefined;
    lenis = new Lenis({ autoRaf: true });
    return () => {
      lenis.destroy();
      lenis = null;
    };
  }, [aktif]);
}

export function gulirKeAtas() {
  if (lenis) lenis.scrollTo(0, { immediate: true });
  else window.scrollTo(0, 0);
}

// Gulir halus ke sebuah elemen (dipakai tombol "Terapkan" dan tur). Tanpa Lenis (reduced motion):
// langsung lompat. `tengah`: elemen diletakkan di tengah layar, bukan di bawah topbar.
const TINGGI_TOPBAR = 64;
export function gulirKeElemen(el, { tengah = false } = {}) {
  if (!el) return;
  const kotak = el.getBoundingClientRect();
  const sisa = tengah ? Math.max(TINGGI_TOPBAR + 16, (window.innerHeight - kotak.height) / 2) : TINGGI_TOPBAR + 24;
  const tujuan = Math.max(0, window.scrollY + kotak.top - sisa);
  if (lenis) lenis.scrollTo(tujuan, { duration: 0.9 });
  else window.scrollTo(0, tujuan);
}

// Tunggu elemen #id muncul (mis. data halaman masih dimuat), lalu gulir ke sana.
export function gulirKeId(id, opsi) {
  const mulai = performance.now();
  const coba = () => {
    const el = document.getElementById(id);
    if (el) return gulirKeElemen(el, opsi);
    if (performance.now() - mulai < 4000) requestAnimationFrame(coba);
    return undefined;
  };
  // satu frame jeda supaya input yang baru diterapkan sempat merender ulang tata letak
  requestAnimationFrame(() => requestAnimationFrame(coba));
}
