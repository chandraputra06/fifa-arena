// Panel "Langkah perhitungan": stepper rumus → substitusi angka → hasil, setara output `npm run cli`.
// Semua teks dan angka datang dari GET /api/langkah/:metode dan mengikuti input/kasus yang aktif;
// komponen ini hanya menampilkan. Radix Tabs memberi navigasi keyboard (panah, Home, End).
import { useEffect, useState } from 'react';
import { Tabs } from 'radix-ui';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, ListOrdered, Rows3, Calculator } from 'lucide-react';
import { useLangkah } from '../api/hooks.js';
import { useMedia } from '../hooks/useMedia.js';
import { TombolKecil } from './ChartCard.jsx';
import { PesanGalat, Skeleton } from './Status.jsx';

function Blok({ label, children }) {
  return (
    <div>
      <p className="text-[0.72rem] text-redup">{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function TabelLangkah({ tabel }) {
  const kanan = new Set(tabel.kanan ?? []);
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="w-full min-w-max text-[0.78rem]">
        <thead>
          <tr className="text-redup">
            {tabel.kolom.map((k, i) => (
              <th key={k} scope="col" className={`px-1 py-1.5 pr-4 font-normal ${kanan.has(i) ? 'text-right' : 'text-left'}`}>
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="angka">
          {tabel.baris.map((b, i) => {
            const terakhir = i === tabel.baris.length - 1 && /^Σ/.test(b[0]);
            return (
              <tr key={i} className={`border-t ${terakhir ? 'border-teks/40 font-medium' : 'border-garis'}`}>
                {b.map((sel, j) => (
                  <td key={j} className={`px-1 py-1.5 pr-4 whitespace-nowrap ${kanan.has(j) ? 'text-right' : j === 0 ? 'font-sans' : ''}`}>
                    {sel}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function IsiLangkah({ langkah, ke }) {
  return (
    <div className="min-w-0 space-y-4">
      <div>
        <h3 className="text-[1.02rem] font-semibold">
          <span className="angka mr-2 text-aksen">{ke}.</span>
          {langkah.judul}
        </h3>
        <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-redup">{langkah.awam}</p>
      </div>
      {langkah.rumus?.length > 0 && (
        <Blok label="Rumus">
          <div className="angka space-y-0.5 overflow-x-auto rounded-md bg-teks/[0.04] px-3 py-2 text-[0.8rem] text-aksen">
            {langkah.rumus.map((r) => (
              <p key={r} className="whitespace-pre">{r}</p>
            ))}
          </div>
        </Blok>
      )}
      {langkah.substitusi?.length > 0 && (
        <Blok label={langkah.rumus?.length ? 'Masukkan angkanya' : 'Perhitungan'}>
          <div className="angka space-y-0.5 overflow-x-auto text-[0.8rem] leading-relaxed">
            {langkah.substitusi.map((s, i) => (
              <p key={i} className="whitespace-pre">{s}</p>
            ))}
          </div>
        </Blok>
      )}
      {langkah.tabel && (
        <Blok label="Tabel">
          <TabelLangkah tabel={langkah.tabel} />
        </Blok>
      )}
      {langkah.hasil && (
        <div className="flex items-stretch gap-3">
          <span className="w-[3px] shrink-0 rounded-full bg-lime cetak:bg-isi" aria-hidden="true" />
          <Blok label="Hasil">
            <p className="angka text-[1.05rem] font-medium break-words">{langkah.hasil}</p>
          </Blok>
        </div>
      )}
      {langkah.catatan && <p className="text-[0.78rem] leading-relaxed text-redup">{langkah.catatan}</p>}
    </div>
  );
}

// metode + param → GET /api/langkah/:metode?param. `id` dipakai sebagai target gulir/tur.
// data: langkah yang sudah ada di respons lain (mis. langkahHitung dari POST /api/id3/latih);
//   kalau diberikan, panel tidak meminta ke /api/langkah. memuat: respons itu sedang diperbarui.
// reset: nilai apa pun (mis. id kasus aktif); bila berubah, stepper kembali ke langkah 1.
export function PanelLangkah({ metode, param, data, memuat = false, aksi, reset, aktif: diaktifkan = true, id = 'langkah-perhitungan', className = '' }) {
  const lebar = useMedia('(min-width: 1024px)');
  const dariApi = useLangkah(metode, param, diaktifkan && data === undefined);
  const query = data === undefined ? dariApi : { data, isError: false, isPlaceholderData: memuat, isFetching: memuat };
  const [aktif, setAktif] = useState('0');
  const [semua, setSemua] = useState(false);
  const daftar = query.data?.langkah ?? [];
  const indeks = Math.min(Number(aktif), Math.max(0, daftar.length - 1));

  // Jumlah langkah bisa berubah (mis. jalur ID3 lebih pendek): jaga indeks tetap sah.
  useEffect(() => {
    if (daftar.length && Number(aktif) > daftar.length - 1) setAktif(String(daftar.length - 1));
  }, [daftar.length, aktif]);

  useEffect(() => {
    if (reset) setAktif('0');
  }, [reset]);

  const pindah = (d) => setAktif(String(Math.min(daftar.length - 1, Math.max(0, indeks + d))));

  return (
    <section id={id} data-tur="langkah" aria-labelledby={`${id}-judul`} className={`scroll-mt-24 rounded-xl border border-garis bg-panel p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <div className="min-w-0 flex-[1_1_18rem]">
          <h2 id={`${id}-judul`} className="flex items-center gap-2 text-[1.05rem] font-semibold">
            <Calculator className="size-4 text-aksen" aria-hidden="true" /> Langkah perhitungan
          </h2>
          <p className="mt-1 text-sm text-redup">
            {query.data ? <>Untuk {query.data.ringkas}. </> : null}
            Ikuti dari rumus sampai hasil. Angkanya ikut berubah saat input atau kasus diganti.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2" data-ekspor-abaikan="ya">
          {aksi}
          <TombolKecil onClick={() => setSemua((v) => !v)} aria-pressed={semua}>
            {semua ? <ListOrdered className="size-3.5" aria-hidden="true" /> : <Rows3 className="size-3.5" aria-hidden="true" />}
            {semua ? 'Satu per satu' : 'Tampilkan semua'}
          </TombolKecil>
        </div>
      </div>

      <div className={`mt-5 transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`} aria-busy={query.isFetching}>
        {query.isError ? (
          <PesanGalat galat={query.error} onCobaLagi={query.refetch} />
        ) : !query.data ? (
          <Skeleton className="h-[320px]" />
        ) : semua ? (
          <ol className="space-y-8">
            {daftar.map((l, i) => (
              <li key={`${l.judul}-${i}`} className={i > 0 ? 'border-t border-garis pt-6' : ''}>
                <IsiLangkah langkah={l} ke={i + 1} />
              </li>
            ))}
          </ol>
        ) : (
          <Tabs.Root value={String(indeks)} onValueChange={setAktif} orientation={lebar ? 'vertical' : 'horizontal'} className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <Tabs.List
              aria-label="Langkah perhitungan"
              className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:border-r lg:border-garis lg:pr-3 lg:pb-0"
            >
              {daftar.map((l, i) => {
                const lewat = i < indeks;
                return (
                  <Tabs.Trigger
                    key={`${l.judul}-${i}`}
                    value={String(i)}
                    className="group flex shrink-0 items-start gap-2.5 rounded-md px-2 py-2 text-left text-[0.8rem] leading-snug text-redup transition-colors hover:bg-teks/[0.04] hover:text-teks data-[state=active]:bg-teks/[0.06] data-[state=active]:text-teks lg:w-full"
                  >
                    <span
                      className={`angka flex size-5 shrink-0 items-center justify-center rounded-full text-[0.68rem] ${
                        i === indeks ? 'bg-lime text-pitch' : lewat ? 'bg-teks/15 text-teks' : 'border border-garis'
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="hidden max-w-[13rem] lg:inline">{l.judul}</span>
                    <span className="sr-only lg:hidden">{l.judul}</span>
                  </Tabs.Trigger>
                );
              })}
            </Tabs.List>
            <div className="min-w-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={indeks}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
                  {daftar.map((l, i) => (
                    <Tabs.Content key={`${l.judul}-${i}`} value={String(i)} className="outline-none">
                      <IsiLangkah langkah={l} ke={i + 1} />
                    </Tabs.Content>
                  ))}
                </motion.div>
              </AnimatePresence>
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-garis pt-4">
                <TombolKecil onClick={() => pindah(-1)} disabled={indeks === 0}>
                  <ChevronLeft className="size-3.5" aria-hidden="true" /> Sebelumnya
                </TombolKecil>
                <span className="angka text-[0.78rem] text-redup" aria-live="polite">
                  {indeks + 1} / {daftar.length}
                </span>
                <TombolKecil onClick={() => pindah(1)} disabled={indeks >= daftar.length - 1}>
                  Berikutnya <ChevronRight className="size-3.5" aria-hidden="true" />
                </TombolKecil>
              </div>
            </div>
          </Tabs.Root>
        )}
      </div>
    </section>
  );
}
