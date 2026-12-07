import { useEffect } from 'react';
import { RouterProvider } from 'react-router/dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { Tooltip } from 'radix-ui';
import { Toaster } from 'sonner';
import { queryClient } from './api/hooks.js';
import { router } from './routes.jsx';
import { useUi } from './store/ui.js';
import { useLenis } from './hooks/useLenis.js';
import { useKurangiGerak } from './hooks/useKurangiGerak.js';

export default function App() {
  const modeCetak = useUi((s) => s.modeCetak);
  const kurangiGerak = useKurangiGerak();

  useEffect(() => {
    document.documentElement.dataset.tema = modeCetak ? 'cetak' : 'gelap';
  }, [modeCetak]);

  useLenis(!kurangiGerak);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Bila OS meminta reduced motion: semua animasi Motion langsung ke nilai akhir
          (lebar meter, dumbbell, transisi halaman). Animasi layout (ranking SAW, indikator
          menu, pilihan simulator) dimatikan di komponennya masing-masing. Grafik Recharts, Lenis,
          angka berjalan, dan skeleton juga ikut berhenti (lihat useTemaGrafik, useLenis,
          NumberTicker, dan index.css). reducedMotion="never" karena skipAnimations sudah
          menangani semuanya, jadi Motion tidak perlu mengecek preferensi itu lagi. */}
      <MotionConfig reducedMotion="never" skipAnimations={kurangiGerak}>
        <Tooltip.Provider delayDuration={150} skipDelayDuration={300}>
          <RouterProvider router={router} />
        </Tooltip.Provider>
      </MotionConfig>
      <Toaster
        position="bottom-right"
        theme={modeCetak ? 'light' : 'dark'}
        toastOptions={{ style: { fontFamily: 'Space Grotesk, sans-serif' } }}
      />
    </QueryClientProvider>
  );
}
