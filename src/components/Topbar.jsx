import { DropdownMenu, Switch } from 'radix-ui';
import { BookOpen, CircleHelp, Compass, Menu, Printer, RotateCw, Search } from 'lucide-react';
import { useUi } from '../store/ui.js';
import { useStatusApi } from '../api/hooks.js';
import { SimbolFA } from './Logo.jsx';
import { HALAMAN } from '../halaman.js';
import { TANDA_PINTASAN } from './PaletPerintah.jsx';

function TombolPalet() {
  const setPaletTerbuka = useUi((s) => s.setPaletTerbuka);
  return (
    <button
      type="button"
      onClick={() => setPaletTerbuka(true)}
      aria-label={`Buka command palette (${TANDA_PINTASAN})`}
      aria-keyshortcuts="Meta+K Control+K"
      className="inline-flex h-9 items-center gap-2 rounded-md border border-garis px-2.5 text-sm text-redup transition-colors hover:border-teks/30 hover:text-teks"
    >
      <Search className="size-4" aria-hidden="true" />
      <span className="hidden md:inline">Cari</span>
      <kbd className="angka hidden rounded border border-garis px-1.5 text-[0.7rem] md:inline">{TANDA_PINTASAN}</kbd>
    </button>
  );
}

// Bantuan: glosarium dan tur ulang (target langkah terakhir tur).
const KELAS_ITEM_MENU =
  'flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm outline-none data-[highlighted]:bg-lime data-[highlighted]:text-pitch';
function TombolBantuan() {
  const bukaGlosarium = useUi((s) => s.bukaGlosarium);
  const mulaiTur = useUi((s) => s.mulaiTur);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        data-tur="bantuan"
        aria-label="Bantuan: glosarium dan tur"
        className="inline-flex h-9 items-center gap-2 rounded-md border border-garis px-2.5 text-sm text-redup transition-colors hover:border-teks/30 hover:text-teks data-[state=open]:text-teks"
      >
        <CircleHelp className="size-4" aria-hidden="true" />
        <span className="hidden md:inline">Bantuan</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-60 rounded-lg border border-garis bg-panel p-1.5 text-teks shadow-xl shadow-carbon/40"
        >
          <DropdownMenu.Item className={KELAS_ITEM_MENU} onSelect={() => bukaGlosarium()}>
            <BookOpen className="size-4" aria-hidden="true" /> Glosarium istilah
          </DropdownMenu.Item>
          <DropdownMenu.Item className={KELAS_ITEM_MENU} onSelect={() => mulaiTur()}>
            <Compass className="size-4" aria-hidden="true" /> Ulangi tur singkat
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-garis" />
          <p className="px-3 py-1.5 text-[0.75rem] leading-snug text-redup">
            Tekan <kbd className="angka rounded border border-garis px-1">{TANDA_PINTASAN}</kbd> untuk mencari halaman, kasus, atau istilah.
          </p>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function StatusApi() {
  const { isPending, isError, error, refetch, isFetching } = useStatusApi();
  if (isPending) {
    return (
      <span className="flex items-center gap-2 text-sm text-redup" role="status">
        <span className="size-2 animate-pulse rounded-full bg-sage" aria-hidden="true" />
        <span className="hidden sm:inline">Menghubungi API…</span>
        <span className="sr-only sm:hidden">Menghubungi API</span>
      </span>
    );
  }
  if (isError) {
    return (
      <span className="flex items-center gap-2 text-sm" role="status" title={error.message}>
        <span className="size-2 rounded-full bg-kalah" aria-hidden="true" />
        <span className="hidden sm:inline">API tidak tersambung</span>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-garis px-2.5 text-sm hover:bg-teks/5"
        >
          <RotateCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
          Coba lagi
        </button>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-2 text-sm text-redup" role="status">
      <span className="size-2 rounded-full bg-sinkron" aria-hidden="true" />
      <span className="hidden sm:inline">API tersambung</span>
    </span>
  );
}

function SaklarModeCetak() {
  const modeCetak = useUi((s) => s.modeCetak);
  const setModeCetak = useUi((s) => s.setModeCetak);
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm">
      <Printer className="size-4 text-redup" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">Mode cetak</span>
      <Switch.Root
        checked={modeCetak}
        onCheckedChange={setModeCetak}
        className="relative h-6 w-11 shrink-0 rounded-full border border-garis bg-teks/10 transition-colors data-[state=checked]:border-pitch data-[state=checked]:bg-pitch"
      >
        <Switch.Thumb className="block size-[18px] translate-x-[2px] rounded-full bg-teks transition-transform duration-200 ease-keluar data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-lime" />
      </Switch.Root>
    </label>
  );
}

// Progress perjalanan: tujuh ruas, ruas yang sudah dilewati terisi, ruas halaman ini lime.
function ProgresPerjalanan({ halaman }) {
  const ke = HALAMAN.findIndex((h) => h.path === halaman?.path);
  if (ke < 0) return <p className="min-w-0 truncate text-sm text-redup">FIFA ARENA</p>;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <p className="min-w-0 truncate text-sm">
        <span className="angka mr-2 text-aksen">{halaman.nomor}</span>
        <span className="text-redup">{halaman.nama}</span>
      </p>
      <div
        role="progressbar"
        aria-label="Posisi di perjalanan belajar ID3"
        aria-valuemin={1}
        aria-valuemax={HALAMAN.length}
        aria-valuenow={ke + 1}
        aria-valuetext={`Langkah ${ke + 1} dari ${HALAMAN.length}`}
        className="hidden shrink-0 items-center gap-1 sm:flex"
      >
        {HALAMAN.map((h, i) => (
          <span
            key={h.path}
            className={`h-1.5 w-4 rounded-full transition-colors duration-300 ${
              i === ke ? 'bg-lime cetak:bg-isi' : i < ke ? 'bg-teks/45' : 'bg-teks/12'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function Topbar({ halaman, onBukaMenu }) {
  return (
    <header className="sticky top-0 z-30 border-b border-garis bg-latar/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-5 sm:px-8 lg:px-12">
        <button
          type="button"
          onClick={onBukaMenu}
          data-tur="menu-mobile"
          className="-ml-2 inline-flex size-10 items-center justify-center rounded-md hover:bg-teks/5 lg:hidden"
          aria-label="Buka menu"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <SimbolFA className="h-5 w-auto text-aksen lg:hidden" />
        <ProgresPerjalanan halaman={halaman} />
        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          <TombolPalet />
          <TombolBantuan />
          <StatusApi />
          <SaklarModeCetak />
        </div>
      </div>
    </header>
  );
}
