// Isi panel samping pohon (halaman 04 dan 05): distribusi simpul, tabel gain lengkap (rinciGain dari API),
// dan alasan sebuah simpul menjadi daun. Komponen ini hanya menampilkan angka dari server.
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { ALASAN_BERHENTI, FITUR_INFO, urutkanNilai } from '../lib/fitur.js';
import { angka, persen } from '../lib/format.js';
import { NilaiEntropy } from './NilaiEntropy.jsx';

const EASE = [0.22, 1, 0.36, 1];
const n4 = (x) => angka(x, 4);

// "Akar" atau "tembakan LEBIH → bola DOMINAN"
export function namaSimpul(jalur) {
  if (!jalur?.length) return 'Akar';
  return jalur.map((j) => `${FITUR_INFO[j.atribut]?.label ?? j.atribut} ${j.nilai}`).join(' → ');
}

// id simpul dari API ("a=V/b=W") → parameter ?simpul= untuk /api/langkah ("a:V,b:W")
export const paramSimpul = (id) => (!id || id === 'akar' ? '' : id.split('/').map((b) => b.replace('=', ':')).join(','));

// Pita distribusi MENANG/TIDAK + angkanya.
export function Distribusi({ distribusi, n, className = '' }) {
  const m = distribusi.MENANG ?? 0;
  const t = distribusi.TIDAK ?? 0;
  return (
    <div className={className}>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-jalur" aria-hidden="true">
        <motion.span className="h-full bg-bola-menang" initial={false} animate={{ width: n ? `${(m / n) * 100}%` : 0 }} transition={{ duration: 0.4, ease: EASE }} />
        <motion.span className="h-full bg-bola-tidak" initial={false} animate={{ width: n ? `${(t / n) * 100}%` : 0 }} transition={{ duration: 0.4, ease: EASE }} />
      </div>
      <p className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[0.82rem]">
        <span>
          <span className="angka text-bola-menang">{m}</span> menang, <span className="angka">{t}</span> tidak
        </span>
        <span className="angka text-redup">n = {n}</span>
      </p>
    </div>
  );
}

// Daftar gain semua pertanyaan yang tersisa, terbesar di atas. pemenang: atribut yang dipilih ID3 (lime).
// Setiap baris bisa dibuka untuk melihat rincian per nilai (n, menang : tidak, H).
export function TabelGain({ daftar, pemenang = null, hInduk }) {
  const urut = [...daftar].sort((a, b) => b.gain - a.gain);
  const maks = Math.max(...urut.map((g) => g.gain), 1e-9);
  const H = hInduk ?? urut[0]?.hInduk;
  return (
    <div>
      <p className="flex justify-between text-[0.75rem] text-redup">
        <span>Pertanyaan</span>
        <span>
          Gain = <span className="angka">{n4(H)}</span> − sisa
        </span>
      </p>
      <ul className="mt-2 space-y-1.5">
        {urut.map((g) => {
          const menang = g.atribut === pemenang;
          return (
            <li key={g.atribut}>
              <details className="group rounded-md open:bg-teks/[0.04]">
                <summary className="flex cursor-pointer list-none flex-col gap-1.5 rounded-md px-2 py-1.5 hover:bg-teks/[0.04] [&::-webkit-details-marker]:hidden">
                  <span className="flex items-baseline justify-between gap-3 text-[0.85rem]">
                    <span className={`flex min-w-0 items-center gap-1 ${menang ? 'font-semibold' : ''}`}>
                      <ChevronRight className="size-3.5 shrink-0 text-redup transition-transform group-open:rotate-90" aria-hidden="true" />
                      <span className="truncate">{FITUR_INFO[g.atribut]?.pertanyaan ?? g.atribut}</span>
                    </span>
                    <span className="angka shrink-0">{n4(g.gain)}</span>
                  </span>
                  <span className="ml-[1.1rem] block h-1.5 overflow-hidden rounded-full bg-jalur" aria-hidden="true">
                    <motion.span
                      className={`block h-full rounded-full ${menang ? 'bg-lime cetak:bg-isi' : 'bg-teks/35'}`}
                      initial={false}
                      animate={{ width: `${Math.max(1, (g.gain / maks) * 100)}%` }}
                      transition={{ duration: 0.45, ease: EASE }}
                    />
                  </span>
                </summary>
                <div className="px-2 pt-1 pb-2.5 pl-[1.6rem]">
                  <table className="w-full text-[0.78rem]">
                    <caption className="sr-only">Rincian gain {FITUR_INFO[g.atribut]?.label}</caption>
                    <thead>
                      <tr className="text-left text-redup">
                        <th scope="col" className="py-1 font-normal">Nilai</th>
                        <th scope="col" className="py-1 text-right font-normal">n</th>
                        <th scope="col" className="py-1 text-right font-normal">M : T</th>
                        <th scope="col" className="py-1 text-right font-normal">H</th>
                      </tr>
                    </thead>
                    <tbody className="angka">
                      {urutkanNilai(g.atribut, g.rincian, (r) => r.nilai).map((r) => (
                        <tr key={r.nilai} className="border-t border-garis">
                          <td className="py-1 font-sans">{r.nilai}</td>
                          <td className="py-1 text-right">{r.n}</td>
                          <td className="py-1 text-right">
                            {r.MENANG} : {r.TIDAK}
                          </td>
                          <td className="py-1 text-right">{r.n ? n4(r.H) : '–'}</td>
                        </tr>
                      ))}
                      <tr className="border-t border-garis text-redup">
                        <td colSpan={3} className="py-1 font-sans">Sisa (rata-rata terbobot)</td>
                        <td className="py-1 text-right text-teks">{n4(g.sisa)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Kelas daun sebagai pil berwarna bola.
export function PilKelas({ kelas, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[0.8rem] font-semibold ${
        kelas === 'MENANG' ? 'bg-bola-menang text-bola-menang-teks' : 'bg-bola-tidak text-bola-tidak-teks'
      } ${className}`}
    >
      {kelas}
    </span>
  );
}

export function AlasanDaun({ simpul }) {
  return (
    <div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <PilKelas kelas={simpul.kelas} />
        <span className="text-sm">
          keyakinan <span className="angka">{persen(simpul.keyakinan, 1)}</span>
        </span>
      </p>
      <p className="mt-2 text-sm leading-relaxed text-redup">
        Berhenti di sini: {ALASAN_BERHENTI[simpul.kodeAlasan] ?? simpul.alasan}
        {simpul.kodeAlasan !== 'murni' && simpul.alasan ? <span className="angka"> ({simpul.alasan})</span> : null}
      </p>
    </div>
  );
}

// Ringkasan lengkap satu simpul pohon (dipakai saat simpul diklik).
export function InfoSimpul({ simpul }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-redup">{simpul.kedalaman === 0 ? 'Akar' : `Level ${simpul.kedalaman}`}</p>
        <p className="mt-0.5 font-semibold">{namaSimpul(simpul.jalur)}</p>
      </div>
      <Distribusi distribusi={simpul.distribusi} n={simpul.n} />
      <p className="text-sm">
        Entropy <NilaiEntropy n={simpul.n} H={simpul.entropy} className="ml-1" />
      </p>
      {simpul.jenis === 'cabang' ? (
        <div className="border-t border-garis pt-4">
          <p className="mb-3 text-sm">
            ID3 bertanya <span className="font-semibold">{FITUR_INFO[simpul.atribut]?.pertanyaan.toLowerCase()}</span>
          </p>
          <TabelGain daftar={simpul.rincianGain} pemenang={simpul.atribut} hInduk={simpul.entropy} />
        </div>
      ) : (
        <div className="border-t border-garis pt-4">
          <AlasanDaun simpul={simpul} />
        </div>
      )}
    </div>
  );
}
