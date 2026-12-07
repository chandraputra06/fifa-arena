// Transisi antarhalaman: fade + geser kecil (±250 ms). Dengan reduced motion, MotionConfig
// di App mematikan pergeseran dan hanya menyisakan fade.
import { Suspense } from 'react';
import { useLocation, useOutlet } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { gulirKeAtas } from '../hooks/useLenis.js';
import { KerangkaHalaman } from './KerangkaHalaman.jsx';

export function PageTransition() {
  const lokasi = useLocation();
  const outlet = useOutlet();
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={gulirKeAtas}>
      <motion.div
        key={lokasi.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } }}
        exit={{ opacity: 0, y: -6, transition: { duration: 0.14, ease: 'easeIn' } }}
      >
        {/* Selama chunk halaman diunduh: kepala halaman + skeleton dengan ukuran yang sama */}
        <Suspense fallback={<KerangkaHalaman path={lokasi.pathname} />}>{outlet}</Suspense>
      </motion.div>
    </AnimatePresence>
  );
}
