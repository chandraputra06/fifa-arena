// Sidebar versi drawer untuk layar < 1024 px (Radix Dialog: fokus terkunci, Esc menutup).
import { Dialog, VisuallyHidden } from 'radix-ui';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { Sidebar } from './Sidebar.jsx';

export function DrawerMenu({ terbuka, setTerbuka }) {
  return (
    <Dialog.Root open={terbuka} onOpenChange={setTerbuka}>
      <AnimatePresence>
        {terbuka && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-40 bg-carbon/70 lg:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-2xl shadow-carbon/60 lg:hidden"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <VisuallyHidden.Root>
                  <Dialog.Title>Menu halaman</Dialog.Title>
                </VisuallyHidden.Root>
                <Sidebar grup="drawer" onPilih={() => setTerbuka(false)} />
                <Dialog.Close
                  className="absolute top-6 right-3 inline-flex size-10 items-center justify-center rounded-md text-offwhite hover:bg-offwhite/10"
                  aria-label="Tutup menu"
                >
                  <X className="size-5" aria-hidden="true" />
                </Dialog.Close>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
