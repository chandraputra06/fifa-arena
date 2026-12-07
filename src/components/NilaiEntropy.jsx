// Entropy sebuah simpul/keranjang. Kalau murni (ada barisnya dan H = 0), tampil badge "murni ✓";
// angka H-nya tetap ada di tooltip (arahkan kursor atau fokus dengan Tab).
import { Tooltip } from 'radix-ui';
import { Check } from 'lucide-react';
import { angka } from '../lib/format.js';
import { PanelTooltip } from './InfoRumus.jsx';

export const murni = (n, H) => n > 0 && H === 0;

export function NilaiEntropy({ n, H, className = '' }) {
  if (!murni(n, H)) return <span className={`angka ${className}`}>H = {angka(H, 4)}</span>;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <span
          tabIndex={0}
          aria-label={`Murni, entropy H = ${angka(H, 4)}`}
          className={`inline-flex cursor-help items-center gap-1 rounded-full bg-teks/10 px-2 py-0.5 font-sans text-[0.74rem] font-medium text-teks ${className}`}
        >
          murni <Check className="size-3" aria-hidden="true" />
        </span>
      </Tooltip.Trigger>
      <PanelTooltip side="top">
        <p className="angka">H = {angka(H, 4)}</p>
        <p className="mt-1 text-redup">Semua baris di sini satu kelas, jadi tidak ada kebingungan yang tersisa.</p>
      </PanelTooltip>
    </Tooltip.Root>
  );
}
