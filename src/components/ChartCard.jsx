// Kartu grafik: judul, keterangan, tombol Tabel/Grafik (padanan aksesibel), dan Unduh PNG.
// Unduh PNG selalu mengekspor versi terang: kartu diberi data-tema="cetak" sebentar
// (token CSS + palet grafik ikut berganti, animasi dimatikan), lalu ditangkap html-to-image.
import { createContext, useContext, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { toast } from 'sonner';
import { useKurangiGerak } from '../hooks/useKurangiGerak.js';
import { Download, Table2, ChartScatter, LoaderCircle } from 'lucide-react';
import { useUi } from '../store/ui.js';
import { PALET } from '../lib/warna.js';

const TemaGrafik = createContext(null);

export function useTemaGrafik() {
  const modeCetak = useUi((s) => s.modeCetak);
  const dariKartu = useContext(TemaGrafik);
  const kurangiGerak = useKurangiGerak();
  const tema = dariKartu?.tema ?? (modeCetak ? 'cetak' : 'gelap');
  // animasi grafik mati saat ekspor PNG dan saat pengguna meminta reduced motion
  return { tema, palet: PALET[tema], animasi: (dariKartu?.animasi ?? true) && !kurangiGerak };
}

const tungguFrame = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));

export function TombolKecil({ children, ...props }) {
  return (
    <button
      type="button"
      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-garis px-2.5 text-[0.8rem] text-redup transition-colors hover:border-teks/30 hover:text-teks disabled:opacity-50"
      {...props}
    >
      {children}
    </button>
  );
}

// lihatTabel/onLihatTabel opsional: dipakai bila halaman perlu membuka tampilan tabel dari luar
// (mis. kasus D1 "buka tabel gain akar"). Tanpa itu, kartu mengatur sendiri.
export function ChartCard({ judul, keterangan, namaFile, tabel, aksi, children, className = '', id, lihatTabel: tabelLuar, onLihatTabel }) {
  const modeCetak = useUi((s) => s.modeCetak);
  const ref = useRef(null);
  const [mengekspor, setMengekspor] = useState(false);
  const [tabelSendiri, setTabelSendiri] = useState(false);
  const lihatTabel = tabelLuar ?? tabelSendiri;
  const setLihatTabel = (nilai) => {
    const baru = typeof nilai === 'function' ? nilai(lihatTabel) : nilai;
    setTabelSendiri(baru);
    onLihatTabel?.(baru);
  };

  const tema = mengekspor || modeCetak ? 'cetak' : 'gelap';

  async function unduh() {
    const sebelumnya = lihatTabel;
    setLihatTabel(false);
    setMengekspor(true);
    try {
      await document.fonts.ready;
      await tungguFrame();
      const url = await toPng(ref.current, {
        pixelRatio: 2,
        backgroundColor: PALET.cetak.permukaan,
        filter: (node) => !(node instanceof HTMLElement && node.dataset.eksporAbaikan === 'ya'),
      });
      const tautan = document.createElement('a');
      tautan.download = `fifa-arena-${namaFile}.png`;
      tautan.href = url;
      tautan.click();
      toast.success('Grafik tersimpan', { description: `fifa-arena-${namaFile}.png (versi terang)` });
    } catch (galat) {
      toast.error('Grafik gagal disimpan', { description: galat?.message ?? 'Coba lagi beberapa saat.' });
    } finally {
      setMengekspor(false);
      setLihatTabel(sebelumnya);
    }
  }

  return (
    <TemaGrafik.Provider value={{ tema, animasi: !mengekspor }}>
      <section
        ref={ref}
        id={id}
        data-kartu={namaFile /* penanda untuk skrip npm run gambar */}
        data-tema={mengekspor ? 'cetak' : undefined}
        aria-label={judul}
        className={`flex min-w-0 scroll-mt-24 flex-col rounded-xl border border-garis bg-panel p-5 text-teks sm:p-6 ${className}`}
      >
        <header className="mb-5 flex flex-wrap items-start gap-x-4 gap-y-3">
          {/* basis 16rem: di layar sempit tombol turun ke baris berikutnya, judul tidak terjepit */}
          <div className="min-w-0 flex-[1_1_16rem]">
            <h2 className="text-[1.05rem] leading-snug font-semibold">{judul}</h2>
            {keterangan && <div className="mt-1 text-sm leading-relaxed text-redup">{keterangan}</div>}
          </div>
          <div className="flex max-w-full flex-wrap items-center gap-2" data-ekspor-abaikan="ya">
            {aksi}
            {tabel && (
              <TombolKecil onClick={() => setLihatTabel((v) => !v)} aria-pressed={lihatTabel}>
                {lihatTabel ? <ChartScatter className="size-3.5" aria-hidden="true" /> : <Table2 className="size-3.5" aria-hidden="true" />}
                {lihatTabel ? 'Grafik' : 'Tabel'}
              </TombolKecil>
            )}
            <TombolKecil onClick={unduh} disabled={mengekspor}>
              {mengekspor ? (
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="size-3.5" aria-hidden="true" />
              )}
              Unduh PNG
            </TombolKecil>
          </div>
        </header>
        <div className="min-w-0 flex-1">{lihatTabel ? tabel : children}</div>
      </section>
    </TemaGrafik.Provider>
  );
}
