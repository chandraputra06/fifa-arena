// Angka yang berjalan dari 0 ke nilai akhir. Dengan reduced motion, langsung tampil nilai akhir.
// Pembaca layar hanya membaca nilai akhir (teks yang berubah disembunyikan dari aksesibilitas).
import { useEffect, useRef } from 'react';
import { animate } from 'motion/react';
import { useKurangiGerak } from '../hooks/useKurangiGerak.js';

export function NumberTicker({ nilai, format, durasi = 1.1, tunda = 0, className = '' }) {
  const ref = useRef(null);
  const kurangiGerak = useKurangiGerak();

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (kurangiGerak) {
      el.textContent = format(nilai);
      return undefined;
    }
    const kontrol = animate(0, nilai, {
      duration: durasi,
      delay: tunda,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        el.textContent = format(v);
      },
    });
    return () => kontrol.stop();
  }, [nilai, format, durasi, tunda, kurangiGerak]);

  return (
    <span className={className}>
      <span ref={ref} aria-hidden="true">
        {format(kurangiGerak ? nilai : 0)}
      </span>
      <span className="sr-only">{format(nilai)}</span>
    </span>
  );
}
