// Kartu "Coba kasus ini" (PRD_REVISI_ID3 bagian 5): cerita singkat, tombol Terapkan, dan hal yang
// perlu diperhatikan. Data dan angka hasilnya dari GET /api/kasus. Status lipat diingat per halaman.
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, FlaskConical, Lightbulb, Play, SlidersHorizontal } from 'lucide-react';
import { useKasusHalaman } from '../api/hooks.js';
import { useUi } from '../store/ui.js';
import { Skeleton } from './Status.jsx';

function Ubin({ kasus, aktif, onTerapkan }) {
  return (
    <button
      type="button"
      onClick={() => onTerapkan(kasus)}
      aria-pressed={aktif}
      aria-label={`${aktif ? 'Diterapkan' : 'Terapkan'} kasus ${kasus.id}: ${kasus.judul}`}
      className={`group flex h-full flex-col items-start rounded-lg border p-4 text-left transition-[border-color,background-color] ${
        aktif
          ? 'border-transparent bg-lime/[0.07] ring-2 ring-lime cetak:bg-isi/[0.06] cetak:ring-isi'
          : 'border-garis hover:border-teks/30 hover:bg-teks/[0.02]'
      }`}
    >
      <span className="flex w-full items-baseline gap-2">
        <span className="angka text-[0.78rem] text-aksen">{kasus.id}</span>
        <span className="min-w-0 flex-1 text-[0.92rem] leading-snug font-medium">{kasus.judul}</span>
      </span>
      <span className="mt-1.5 text-[0.82rem] leading-snug text-redup">{kasus.cerita}</span>
      <span
        className={`mt-auto inline-flex items-center gap-1.5 pt-3 text-[0.78rem] font-medium ${aktif ? 'text-aksen' : 'text-redup group-hover:text-teks'}`}
        aria-hidden="true"
      >
        {aktif ? <Check className="size-3.5" /> : <Play className="size-3.5" />}
        {aktif ? 'Diterapkan' : 'Terapkan'}
      </span>
    </button>
  );
}

function StatusKasus({ aktif, kustom }) {
  if (aktif) {
    return (
      <div className="rounded-lg border-l-[3px] border-lime bg-teks/[0.03] px-4 py-3 cetak:border-isi">
        <p className="text-sm">
          <span className="font-medium">Yang perlu diperhatikan. </span>
          <span className="text-redup">{aktif.perhatikan}</span>
        </p>
        <dl className="mt-3 flex flex-wrap gap-2">
          {aktif.hasil.map((h, i) => (
            <div key={`${h.label}-${i}`} className="rounded-md border border-garis px-2.5 py-1.5">
              <dt className="text-[0.7rem] text-redup">{h.label}</dt>
              <dd className="angka text-[0.85rem]">{h.teks}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }
  if (kustom) {
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm text-redup">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-garis px-2 py-1 text-teks">
          <SlidersHorizontal className="size-3.5" aria-hidden="true" /> Input kustom
        </span>
        Angka di halaman ini mengikuti pilihanmu sendiri. Pilih kasus untuk kembali ke contoh.
      </p>
    );
  }
  return <p className="text-sm text-redup">Pilih satu kasus. Input terisi otomatis, lalu halaman menggulir ke hasilnya.</p>;
}

export function KartuKasus({ path, aktif, kustom, onTerapkan, className = '' }) {
  const { halaman, isError } = useKasusHalaman(path);
  const terlipat = useUi((s) => Boolean(s.kasusTerlipat[path]));
  const setTerlipat = useUi((s) => s.setKasusTerlipat);
  const idIsi = `isi-kasus-${path.replace(/\W/g, '') || 'beranda'}`;

  if (isError) return null; // kartu bantuan; halaman tetap bisa dipakai tanpa kasus
  if (!halaman) return <Skeleton className={`h-[260px] ${className}`} />;

  return (
    <section data-tur="kasus" aria-labelledby="judul-kasus" className={`rounded-xl border border-garis bg-panel ${className}`}>
      <div className="flex items-start gap-3 p-5 sm:px-6">
        <FlaskConical className="mt-0.5 size-5 shrink-0 text-aksen" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 id="judul-kasus" className="text-[1.05rem] font-semibold">
            {halaman.judul}
            {terlipat && aktif && <span className="angka ml-2 text-[0.8rem] font-normal text-aksen">{aktif.id} aktif</span>}
          </h2>
          <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-redup">{halaman.konteks}</p>
        </div>
        <button
          type="button"
          onClick={() => setTerlipat(path, !terlipat)}
          aria-expanded={!terlipat}
          aria-controls={idIsi}
          className="-mt-1 -mr-2 inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[0.8rem] text-redup hover:bg-teks/5 hover:text-teks"
        >
          <span className="hidden sm:inline">{terlipat ? 'Buka' : 'Lipat'}</span>
          <ChevronDown className={`size-4 transition-transform duration-200 ${terlipat ? '' : 'rotate-180'}`} aria-hidden="true" />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {!terlipat && (
          <motion.div
            id={idIsi}
            key="isi"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 sm:px-6 sm:pb-6">
              <div className={`grid gap-2.5 sm:grid-cols-2 ${halaman.kasus.length > 4 ? 'xl:grid-cols-3' : halaman.kasus.length > 2 ? 'xl:grid-cols-4' : ''}`}>
                {halaman.kasus.map((k) => (
                  <Ubin key={k.id} kasus={k} aktif={aktif?.id === k.id} onTerapkan={onTerapkan} />
                ))}
              </div>
              <div className="mt-4" aria-live="polite">
                <StatusKasus aktif={aktif} kustom={kustom} />
              </div>
              <div className="mt-4 space-y-1.5 border-t border-garis pt-3 text-[0.82rem] leading-relaxed text-redup">
                <p className="flex gap-2">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-aksen" aria-hidden="true" />
                  <span>{halaman.petunjuk}</span>
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
