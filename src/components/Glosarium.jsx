// Glosarium: panel samping berisi istilah dengan bahasa sederhana, bisa dicari.
// Dibuka dari tombol Bantuan di topbar, palette ⌘K, atau istilah bergaris titik di teks (<Istilah>).
import { useEffect, useMemo, useState } from 'react';
import { Dialog, Tooltip } from 'radix-ui';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, Search, X } from 'lucide-react';
import { ISTILAH, KELOMPOK, cariIstilah } from '../lib/glosarium.js';
import { useUi } from '../store/ui.js';
import { PanelTooltip } from './InfoRumus.jsx';

const normal = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function Glosarium() {
  const { terbuka, fokus } = useUi((s) => s.glosarium);
  const tutup = useUi((s) => s.tutupGlosarium);
  const [cari, setCari] = useState('');

  const tampil = useMemo(() => {
    const kata = normal(cari).split(/\s+/).filter(Boolean);
    if (!kata.length) return ISTILAH;
    return ISTILAH.filter((i) => {
      const teks = normal(`${i.istilah} ${i.simbol ?? ''} ${i.arti}`);
      return kata.every((k) => teks.includes(k));
    });
  }, [cari]);

  // Buka langsung ke satu istilah: kosongkan pencarian, gulir, dan sorot sebentar.
  useEffect(() => {
    if (!terbuka) return undefined;
    setCari('');
    if (!fokus) return undefined;
    const t = setTimeout(() => {
      const el = document.getElementById(`istilah-${fokus}`);
      el?.scrollIntoView({ block: 'center' });
      el?.focus({ preventScroll: true });
    }, 220);
    return () => clearTimeout(t);
  }, [terbuka, fokus]);

  return (
    <Dialog.Root open={terbuka} onOpenChange={(v) => !v && tutup()}>
      <AnimatePresence>
        {terbuka && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-carbon/50"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby="glosarium-ket">
              <motion.div
                className="fixed inset-y-0 right-0 z-50 flex w-[min(460px,100vw)] flex-col border-l border-garis bg-panel text-teks shadow-2xl shadow-carbon/50"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="flex items-start gap-3 border-b border-garis px-5 pt-5 pb-4">
                  <BookOpen className="mt-1 size-5 shrink-0 text-aksen" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <Dialog.Title className="text-lg font-semibold">Glosarium</Dialog.Title>
                    <p id="glosarium-ket" className="mt-0.5 text-sm text-redup">
                      {ISTILAH.length} istilah di dashboard ini, dijelaskan tanpa rumus.
                    </p>
                  </div>
                  <Dialog.Close className="-mt-1 -mr-2 inline-flex size-9 items-center justify-center rounded-md text-redup hover:bg-teks/5 hover:text-teks" aria-label="Tutup glosarium">
                    <X className="size-5" aria-hidden="true" />
                  </Dialog.Close>
                </div>
                <div className="border-b border-garis px-5 py-3">
                  <label className="flex items-center gap-2.5 rounded-md border border-garis bg-latar px-3">
                    <Search className="size-4 shrink-0 text-redup" aria-hidden="true" />
                    <span className="sr-only">Cari istilah</span>
                    <input
                      value={cari}
                      onChange={(e) => setCari(e.target.value)}
                      placeholder="Cari, misalnya entropy atau bobot"
                      className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-redup"
                      autoFocus={!fokus}
                    />
                  </label>
                </div>
                <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4" data-lenis-prevent>
                  {tampil.length === 0 && (
                    <p className="py-10 text-center text-sm text-redup">Tidak ada istilah yang cocok. Coba kata lain, misalnya “peluang”.</p>
                  )}
                  {KELOMPOK.map((k) => {
                    const isi = tampil.filter((i) => i.kelompok === k);
                    if (!isi.length) return null;
                    return (
                      <section key={k} className="mb-6" aria-labelledby={`kelompok-${normal(k).replace(/\W/g, '-')}`}>
                        <h3 id={`kelompok-${normal(k).replace(/\W/g, '-')}`} className="mb-1 text-[0.78rem] text-redup">{k}</h3>
                        <dl>
                          {isi.map((i) => (
                            <div
                              key={i.id}
                              id={`istilah-${i.id}`}
                              tabIndex={-1}
                              className={`scroll-mt-4 border-t border-garis py-3 outline-none first:border-t-0 ${
                                fokus === i.id ? 'rounded-md bg-lime/10 px-3 ring-1 ring-lime/60 cetak:bg-isi/10 cetak:ring-isi/60' : ''
                              }`}
                            >
                              <dt className="flex items-baseline gap-2 font-medium">
                                {i.istilah}
                                {i.simbol && <span className="angka text-[0.8rem] font-normal text-aksen">{i.simbol}</span>}
                              </dt>
                              <dd className="mt-1 text-sm leading-relaxed text-redup">{i.arti}</dd>
                            </div>
                          ))}
                        </dl>
                      </section>
                    );
                  })}
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

// Istilah bergaris titik di dalam teks: arahkan kursor untuk arti singkat, klik untuk glosarium.
export function Istilah({ id, children }) {
  const buka = useUi((s) => s.bukaGlosarium);
  const data = cariIstilah(id);
  if (!data) return children;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          onClick={() => buka(id)}
          className="cursor-help text-teks underline decoration-redup decoration-dotted underline-offset-[3px] hover:decoration-aksen"
        >
          {children ?? data.istilah}
        </button>
      </Tooltip.Trigger>
      <PanelTooltip side="top">
        <p className="font-medium">
          {data.istilah} {data.simbol && <span className="angka text-aksen">{data.simbol}</span>}
        </p>
        <p className="mt-1 text-redup">{data.arti}</p>
        <p className="mt-2 text-[0.75rem] text-redup">Klik untuk membuka glosarium.</p>
      </PanelTooltip>
    </Tooltip.Root>
  );
}
