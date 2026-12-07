// Animasi perubahan input saat kasus diterapkan: slider dan angka bergerak ke nilai baru,
// bukan melompat. Dengan reduced motion nilai langsung diganti.
import { animate } from 'motion/react';

const berjalan = new Map();
const kurangiGerak = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// kunci: nama animasi (yang lama dihentikan bila kunci sama). dari/ke: angka atau array angka.
export function animasiNilai(kunci, dari, ke, setNilai, { durasi = 0.55, bulatkan = (x) => x } = {}) {
  berjalan.get(kunci)?.stop();
  berjalan.delete(kunci);
  const sama = Array.isArray(ke) ? ke.every((v, i) => v === dari?.[i]) : dari === ke;
  if (kurangiGerak() || sama || dari == null) {
    setNilai(ke);
    return;
  }
  const kendali = animate(0, 1, {
    duration: durasi,
    ease: [0.22, 1, 0.36, 1],
    onUpdate: (p) => {
      setNilai(Array.isArray(ke) ? ke.map((v, i) => bulatkan(dari[i] + (v - dari[i]) * p)) : bulatkan(dari + (ke - dari) * p));
    },
    onComplete: () => {
      setNilai(ke);
      berjalan.delete(kunci);
    },
  });
  berjalan.set(kunci, kendali);
}
