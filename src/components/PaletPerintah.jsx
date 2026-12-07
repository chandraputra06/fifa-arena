// Command palette (⌘K di macOS, Ctrl+K di Windows/Linux): pindah halaman dan menjalankan tindakan.
// cmdk untuk daftar + pencarian; Radix Dialog untuk fokus terkunci, Esc, dan judul aksesibel
// (Command.Dialog bawaan cmdk tidak menyertakan Dialog.Title, sehingga Radix memberi peringatan).
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Command } from 'cmdk';
import { Dialog, VisuallyHidden } from 'radix-ui';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, BookOpen, Compass, CornerDownLeft, Printer, Search } from 'lucide-react';
import { HALAMAN, cariHalaman } from '../halaman.js';
import { useKasus } from '../api/hooks.js';
import { ISTILAH } from '../lib/glosarium.js';
import { pramuat } from '../muatHalaman.js';
import { useUi } from '../store/ui.js';
import { gulirKeAtas } from '../hooks/useLenis.js';

export const diMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const TANDA_PINTASAN = diMac ? '⌘K' : 'Ctrl K';

function Item({ onSelect, ikon, judul, keterangan, nilai, keywords, onSorot }) {
  return (
    <Command.Item
      value={nilai}
      keywords={keywords}
      onSelect={onSelect}
      onPointerMove={onSorot}
      className="group flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm data-[selected=true]:bg-lime data-[selected=true]:text-pitch"
    >
      <span className="flex w-8 shrink-0 justify-center text-redup group-data-[selected=true]:text-pitch">{ikon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{judul}</span>
        {keterangan && (
          <span className="block truncate text-[0.78rem] text-redup group-data-[selected=true]:text-pitch/75">{keterangan}</span>
        )}
      </span>
    </Command.Item>
  );
}

// Pencarian per kata (bukan fuzzy per huruf): setiap kata yang diketik harus muncul di judul
// atau kata kunci item. Item yang cocok di judulnya diurutkan lebih dulu.
const normal = (teks) => teks.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function saring(nilai, cari, keywords = []) {
  const kata = normal(cari).split(/\s+/).filter(Boolean);
  if (!kata.length) return 1;
  const judul = normal(nilai);
  const semua = `${judul} ${normal(keywords.join(' '))}`;
  if (!kata.every((k) => semua.includes(k))) return 0;
  return kata.every((k) => judul.includes(k)) ? 1 : 0.5;
}

export function PaletPerintah() {
  const terbuka = useUi((s) => s.paletTerbuka);
  const setTerbuka = useUi((s) => s.setPaletTerbuka);
  const modeCetak = useUi((s) => s.modeCetak);
  const setModeCetak = useUi((s) => s.setModeCetak);
  const navigasi = useNavigate();
  const mulaiTur = useUi((s) => s.mulaiTur);
  const bukaGlosarium = useUi((s) => s.bukaGlosarium);
  const { data: dataKasus } = useKasus();
  const [cari, setCari] = useState('');
  useEffect(() => {
    if (!terbuka) setCari('');
  }, [terbuka]);
  const kelasGrup = 'mt-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[0.75rem] [&_[cmdk-group-heading]]:text-redup';

  useEffect(() => {
    const tombol = (e) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setTerbuka(!useUi.getState().paletTerbuka);
      }
    };
    document.addEventListener('keydown', tombol);
    return () => document.removeEventListener('keydown', tombol);
  }, [setTerbuka]);

  const jalankan = (aksi) => () => {
    setTerbuka(false);
    aksi();
  };

  return (
    <Dialog.Root open={terbuka} onOpenChange={setTerbuka}>
      <AnimatePresence>
        {terbuka && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-carbon/60 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed top-[12vh] left-1/2 z-50 w-[min(640px,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-xl border border-garis bg-panel text-teks shadow-2xl shadow-carbon/50"
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              >
                <VisuallyHidden.Root>
                  <Dialog.Title>Command palette</Dialog.Title>
                </VisuallyHidden.Root>
                <Command label="Command palette" loop filter={saring}>
                  <div className="flex items-center gap-3 border-b border-garis px-4">
                    <Search className="size-4 shrink-0 text-redup" aria-hidden="true" />
                    <Command.Input
                      autoFocus
                      value={cari}
                      onValueChange={setCari}
                      placeholder="Cari halaman, kasus, istilah, atau tindakan…"
                      className="h-14 w-full bg-transparent text-[0.95rem] outline-none placeholder:text-redup"
                    />
                    <kbd className="angka shrink-0 rounded border border-garis px-1.5 py-0.5 text-[0.7rem] text-redup">Esc</kbd>
                  </div>
                  <Command.List className="max-h-[min(420px,60vh)] overflow-y-auto overscroll-contain p-2" data-lenis-prevent>
                    <Command.Empty className="px-3 py-8 text-center text-sm text-redup">
                      Tidak ada yang cocok. Coba kata lain, misalnya “entropy” atau “gain”.
                    </Command.Empty>
                    <Command.Group heading="Halaman" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[0.75rem] [&_[cmdk-group-heading]]:text-redup">
                      {HALAMAN.map((h) => (
                        <Item
                          key={h.path}
                          nilai={`${h.nomor} ${h.nama}`}
                          keywords={[h.ringkas, h.kataKunci, h.judul].filter(Boolean)}
                          onSorot={() => pramuat(h.path)}
                          onSelect={jalankan(() => navigasi(h.path))}
                          ikon={<span className="angka">{h.nomor}</span>}
                          judul={h.nama}
                          keterangan={h.siap ? h.ringkas : `${h.ringkas} (sedang disiapkan)`}
                        />
                      ))}
                    </Command.Group>
                    <Command.Group heading="Tindakan" className="mt-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[0.75rem] [&_[cmdk-group-heading]]:text-redup">
                      <Item
                        nilai="mode cetak"
                        keywords={['print', 'terang', 'laporan', 'tema']}
                        onSelect={jalankan(() => setModeCetak(!modeCetak))}
                        ikon={<Printer className="size-4" aria-hidden="true" />}
                        judul={modeCetak ? 'Matikan Mode cetak' : 'Nyalakan Mode cetak'}
                        keterangan="Latar terang untuk tangkapan layar laporan"
                      />
                      <Item
                        nilai="ulangi tur singkat"
                        keywords={['panduan', 'bantuan', 'tutorial', 'tour']}
                        onSelect={jalankan(mulaiTur)}
                        ikon={<Compass className="size-4" aria-hidden="true" />}
                        judul="Ulangi tur singkat"
                        keterangan="Lima langkah pengenalan dashboard"
                      />
                      <Item
                        nilai="buka glosarium"
                        keywords={['istilah', 'kamus', 'arti', 'bantuan']}
                        onSelect={jalankan(() => bukaGlosarium())}
                        ikon={<BookOpen className="size-4" aria-hidden="true" />}
                        judul="Buka glosarium"
                        keterangan="Arti istilah dengan bahasa sederhana"
                      />
                      <Item
                        nilai="gulir ke atas"
                        keywords={['atas', 'top']}
                        onSelect={jalankan(gulirKeAtas)}
                        ikon={<ArrowUp className="size-4" aria-hidden="true" />}
                        judul="Gulir ke atas halaman"
                      />
                    </Command.Group>
                    {dataKasus && (
                      <Command.Group heading="Kasus contoh" className={kelasGrup}>
                        {dataKasus.kasus
                          .filter((k) => cariHalaman(k.path)?.siap)
                          .map((k) => (
                            <Item
                              key={k.id}
                              nilai={`kasus ${k.id} ${k.judul}`}
                              keywords={[k.cerita, k.kataKunci ?? '', cariHalaman(k.path)?.nama ?? ''].filter(Boolean)}
                              onSorot={() => pramuat(k.path)}
                              onSelect={jalankan(() => navigasi(`${k.path}?kasus=${k.id}`))}
                              ikon={<span className="angka text-[0.78rem]">{k.id}</span>}
                              judul={k.judul}
                              keterangan={`${cariHalaman(k.path)?.nama}: ${k.cerita}`}
                            />
                          ))}
                      </Command.Group>
                    )}
                    {cari.trim() && (
                      <Command.Group heading="Istilah" className={kelasGrup}>
                        {ISTILAH.map((i) => (
                          <Item
                            key={i.id}
                            nilai={`istilah ${i.istilah}`}
                            keywords={[i.simbol ?? '', i.arti].filter(Boolean)}
                            onSelect={jalankan(() => bukaGlosarium(i.id))}
                            ikon={i.simbol ? <span className="angka text-[0.78rem]">{i.simbol}</span> : <BookOpen className="size-4" aria-hidden="true" />}
                            judul={i.istilah}
                            keterangan={i.arti}
                          />
                        ))}
                      </Command.Group>
                    )}
                  </Command.List>
                  <div className="flex items-center gap-4 border-t border-garis px-4 py-2.5 text-[0.75rem] text-redup" aria-hidden="true">
                    <span className="flex items-center gap-1.5">
                      <kbd className="angka rounded border border-garis px-1">↑</kbd>
                      <kbd className="angka rounded border border-garis px-1">↓</kbd> pilih
                    </span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="rounded border border-garis px-1">
                        <CornerDownLeft className="inline size-3" />
                      </kbd>{' '}
                      buka
                    </span>
                    <span className="ml-auto angka">{TANDA_PINTASAN}</span>
                  </div>
                </Command>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
