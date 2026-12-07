// Membaca media query CSS dari React, ikut berubah saat layar diubah ukurannya.
import { useCallback, useSyncExternalStore } from 'react';

export function useMedia(kueri) {
  const langganan = useCallback(
    (ubah) => {
      const mq = window.matchMedia(kueri);
      mq.addEventListener('change', ubah);
      return () => mq.removeEventListener('change', ubah);
    },
    [kueri],
  );
  return useSyncExternalStore(langganan, () => window.matchMedia(kueri).matches, () => false);
}
