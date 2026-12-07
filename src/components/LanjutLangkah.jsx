// Tombol di bawah setiap halaman: lanjut ke langkah berikutnya di perjalanan belajar ID3.
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { halamanBerikutnya } from '../halaman.js';
import { pramuat } from '../muatHalaman.js';

export function LanjutLangkah({ path }) {
  const berikut = halamanBerikutnya(path);
  if (!berikut) return null;
  return (
    <nav aria-label="Langkah berikutnya" className="mt-16 border-t border-garis pt-8">
      <Link
        to={berikut.path}
        onMouseEnter={() => pramuat(berikut.path)}
        onFocus={() => pramuat(berikut.path)}
        className="group flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-garis bg-panel px-6 py-5 transition-colors hover:border-lime cetak:hover:border-isi"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-redup">Lanjut ke langkah berikutnya</span>
          <span className="mt-1 block text-[1.25rem] font-semibold">
            <span className="angka mr-3 text-aksen">{berikut.nomor}</span>
            {berikut.nama}
          </span>
          <span className="mt-1 block text-sm text-redup">{berikut.ringkas}</span>
        </span>
        <span className="inline-flex size-11 items-center justify-center rounded-full bg-lime text-pitch transition-transform group-hover:translate-x-1 cetak:bg-isi cetak:text-offwhite">
          <ArrowRight className="size-5" aria-hidden="true" />
        </span>
      </Link>
    </nav>
  );
}
