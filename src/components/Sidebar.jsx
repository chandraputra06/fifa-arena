// Sidebar Deep Pitch: tujuh langkah perjalanan belajar ID3, diberi nomor 01–07 karena memang urutan.
// Menu aktif berlatar lime; blok lime meluncur ke menu baru (layoutId).
import { NavLink, Link } from 'react-router';
import { motion, LayoutGroup } from 'motion/react';
import { HALAMAN } from '../halaman.js';
import { pramuat } from '../muatHalaman.js';
import { useKurangiGerak } from '../hooks/useKurangiGerak.js';
import { Logo } from './Logo.jsx';

function ItemMenu({ halaman, onPilih }) {
  const kurangiGerak = useKurangiGerak(); // reduced motion: blok lime langsung pindah, tidak meluncur
  return (
    <li>
      <NavLink
        to={halaman.path}
        end
        onClick={onPilih}
        onMouseEnter={() => pramuat(halaman.path)}
        onFocus={() => pramuat(halaman.path)}
        className="group relative flex min-h-11 items-center gap-3 rounded-md px-3 py-2 outline-offset-0"
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.span
                layoutId={kurangiGerak ? undefined : 'indikator-menu'}
                className="absolute inset-0 rounded-md bg-lime"
                transition={{ type: 'spring', stiffness: 520, damping: 42 }}
              />
            )}
            {!isActive && (
              <span className="absolute inset-0 rounded-md bg-offwhite/0 transition-colors group-hover:bg-offwhite/[0.06]" />
            )}
            <span className={`angka relative z-10 w-6 text-sm ${isActive ? 'text-pitch' : 'text-sage group-hover:text-offwhite'}`}>
              {halaman.nomor}
            </span>
            <span className="relative z-10 min-w-0 flex-1">
              <span className={`block text-[0.95rem] leading-tight ${isActive ? 'font-semibold text-pitch' : 'text-offwhite/85 group-hover:text-offwhite'}`}>
                {halaman.nama}
              </span>
              {!halaman.siap && (
                <span className={`mt-0.5 block text-[0.72rem] ${isActive ? 'text-pitch/75' : 'text-sage'}`}>sedang disiapkan</span>
              )}
            </span>
          </>
        )}
      </NavLink>
    </li>
  );
}

// `grup` membedakan sidebar desktop dan drawer, supaya animasi indikatornya tidak saling bertabrakan.
export function Sidebar({ grup = 'desktop', onPilih }) {
  return (
    <LayoutGroup id={grup}>
      <div className="flex h-full flex-col bg-pitch text-offwhite">
        <Link to="/" onClick={onPilih} className="mx-3 mt-5 mb-8 flex h-12 items-center rounded-md px-3" aria-label="FIFA ARENA, ke Beranda">
          <Logo />
        </Link>

        <nav aria-labelledby={`judul-perjalanan-${grup}`} data-tur={grup === 'desktop' ? 'menu' : undefined} className="flex-1 overflow-y-auto px-3">
          <p id={`judul-perjalanan-${grup}`} className="mb-2 px-3 text-sm text-sage">
            Belajar ID3 dalam 7 langkah
          </p>
          <ol className="space-y-1">
            {HALAMAN.map((h) => (
              <ItemMenu key={h.path} halaman={h} onPilih={onPilih} />
            ))}
          </ol>
        </nav>

        <div className="border-t border-offwhite/10 px-6 py-5 text-[0.8rem] leading-relaxed text-sage">
          <p>Data simulasi, seed 20261204</p>
          <p>1 Sep – 30 Nov 2026 (WITA)</p>
        </div>
      </div>
    </LayoutGroup>
  );
}
