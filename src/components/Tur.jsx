// Tur singkat 5 langkah untuk kunjungan pertama: sorotan (spotlight) pada bagian penting halaman.
// Bisa dilewati (Esc atau "Lewati tur") dan diulang dari tombol Bantuan atau palette ⌘K.
// Status "sudah selesai" disimpan di localStorage, jadi tur tidak muncul lagi setelah ditutup.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { useUi } from '../store/ui.js';
import { gulirKeElemen } from '../hooks/useLenis.js';
import { TANDA_PINTASAN } from './PaletPerintah.jsx';

// Tur lintas halaman (PRD revisi bagian 4): Beranda → Entropy & Gain → Playground → Pohon → Telusur.
// Bila langkah ada di halaman lain, tur pindah halaman dulu lalu menunggu targetnya muncul (data dimuat).
const LANGKAH = [
  {
    path: '/',
    target: ['[data-tur="kuis"]'],
    judul: 'Satu pertanyaan untuk dimulai',
    isi: 'Kalau hanya boleh bertanya satu hal untuk menebak pemenang, apa yang kamu tanyakan? Pilih jawabanmu di kuis ini, lalu lihat pilihan ID3. Semua angkanya dihitung di server.',
  },
  {
    path: '/entropy',
    target: ['#panggung'],
    judul: 'Bola, keranjang, dan kebingungan',
    isi: 'Dua belas bola: hijau menang, abu tidak. Ajukan satu pertanyaan dan bola terbagi ke keranjang. Makin seragam warnanya, makin kecil entropy, makin besar gain.',
  },
  {
    path: '/playground',
    target: ['[data-tur="tabel-playground"]'],
    judul: 'Ubah datanya sendiri',
    isi: 'Ganti sel mana pun atau terapkan preset “Dunia pay-to-win”. Server melatih ulang pohonnya dan kamu bisa melihat apakah ID3 berubah pikiran.',
  },
  {
    path: '/pohon',
    target: ['#panggung-pohon'],
    judul: 'Pohon tumbuh langkah demi langkah',
    isi: 'Tekan Putar untuk melihat ID3 bekerja pada data asli, atau Langkah untuk maju satu per satu. Kecepatannya bisa diatur 0,5× sampai 2×.',
  },
  {
    path: '/aturan',
    target: ['[data-tur="telusur"]'],
    judul: 'Dari pohon ke tebakan',
    isi: `Pilih pertandingan nyata dan lihat jalurnya menyala sampai daun. Butuh arti istilah atau ingin mengulang tur ini? Buka tombol Bantuan di atas, atau tekan ${TANDA_PINTASAN}.`,
  },
];

const JARAK = 8; // ruang di sekitar sorotan
const LEBAR_KARTU = 340;

const terlihat = (el) => el && el.getClientRects().length > 0 && el.getBoundingClientRect().width > 0;
function cariTarget(daftar) {
  for (const s of daftar) {
    const el = [...document.querySelectorAll(s)].find(terlihat);
    if (el) return el;
  }
  return null;
}

function posisiKartu(kotak, tinggiKartu) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const lebar = Math.min(LEBAR_KARTU, vw - 32);
  // target belum ada, atau (sesaat) masih di luar layar: kartu di tengah supaya tombolnya tetap terjangkau
  if (!kotak || kotak.top > vh - 40 || kotak.bottom < 40) return { left: (vw - lebar) / 2, top: Math.max(16, (vh - tinggiKartu) / 2), lebar };
  const jepit = (x, min, max) => Math.max(min, Math.min(max, x));
  // target tinggi di kiri (sidebar): kartu di sebelah kanannya
  if (kotak.height > vh * 0.5 && kotak.right + 16 + lebar < vw) {
    return { left: kotak.right + 16, top: jepit(kotak.top + 80, 16, vh - tinggiKartu - 16), lebar };
  }
  const left = jepit(kotak.left, 16, vw - lebar - 16);
  if (kotak.bottom + 12 + tinggiKartu < vh - 8) return { left, top: kotak.bottom + 12, lebar };
  if (kotak.top - 12 - tinggiKartu > 8) return { left, top: kotak.top - 12 - tinggiKartu, lebar };
  return { left, top: jepit(vh - tinggiKartu - 16, 16, vh - tinggiKartu - 16), lebar };
}

const BATAS_TUNGGU = 6000; // ms: halaman baru perlu dimuat dan datanya diambil dulu

function LapisanTur({ langkah, siap, ke, total, onLanjut, onKembali, onLewati }) {
  const [kotak, setKotak] = useState(null);
  const [tinggiKartu, setTinggiKartu] = useState(200);
  const kartu = useRef(null);
  const tombolUtama = useRef(null);

  // Cari target (bisa belum ada bila data halaman masih dimuat), gulir ke sana, lalu ikuti posisinya.
  useEffect(() => {
    let el = null;
    let bingkai;
    const mulai = performance.now();
    setKotak(null); // jangan tampilkan sorotan langkah lama di halaman baru
    if (!siap) return undefined; // tunggu sampai URL sudah berganti ke halaman langkah ini
    const ukur = () => {
      if (!el || !el.isConnected) el = cariTarget(langkah.target);
      if (el) {
        const r = el.getBoundingClientRect();
        setKotak((lama) =>
          lama && lama.top === r.top && lama.left === r.left && lama.width === r.width && lama.height === r.height
            ? lama
            : { top: r.top, left: r.left, width: r.width, height: Math.min(r.height, window.innerHeight - 32), right: r.right, bottom: Math.min(r.bottom, window.innerHeight - 16) },
        );
      }
      bingkai = requestAnimationFrame(ukur);
    };
    let ulang;
    const gulirBila = (target) => {
      const r = target.getBoundingClientRect();
      const vh = window.innerHeight;
      const tinggi = r.height >= vh * 0.6;
      // target tinggi cukup kelihatan bagian atasnya; target pendek harus utuh di layar
      const diLayar = tinggi ? r.top >= 64 && r.top <= vh * 0.35 : r.top >= 72 && r.bottom <= vh - 24;
      if (!diLayar) gulirKeElemen(target, { tengah: !tinggi });
      return diLayar;
    };
    const tunggu = () => {
      el = cariTarget(langkah.target);
      if (el || performance.now() - mulai > BATAS_TUNGGU) {
        if (el) {
          gulirBila(el);
          // isi halaman yang baru dimuat bisa masih bertambah tinggi saat gulir pertama: periksa lagi
          ulang = setTimeout(() => el?.isConnected && gulirBila(el), 1100);
        }
        ukur();
      } else bingkai = requestAnimationFrame(tunggu);
    };
    tunggu();
    return () => {
      cancelAnimationFrame(bingkai);
      clearTimeout(ulang);
    };
  }, [langkah, siap]);

  useLayoutEffect(() => {
    if (kartu.current) setTinggiKartu(kartu.current.offsetHeight);
  }, [ke, kotak?.width]);

  useEffect(() => {
    tombolUtama.current?.focus({ preventScroll: true });
  }, [ke]);

  // Esc melewati tur; Tab tetap berputar di dalam kartu.
  const tombol = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onLewati();
    } else if (e.key === 'Tab') {
      const fokus = [...kartu.current.querySelectorAll('button')];
      const i = fokus.indexOf(document.activeElement);
      const berikut = e.shiftKey ? (i <= 0 ? fokus.length - 1 : i - 1) : (i + 1) % fokus.length;
      e.preventDefault();
      fokus[berikut]?.focus();
    }
  };

  const vw = typeof window === 'undefined' ? 0 : window.innerWidth;
  const vh = typeof window === 'undefined' ? 0 : window.innerHeight;
  const lubang = kotak && { x: kotak.left - JARAK, y: kotak.top - JARAK, width: kotak.width + JARAK * 2, height: kotak.height + JARAK * 2 };
  const pos = posisiKartu(kotak && { ...kotak, right: kotak.left + kotak.width, bottom: kotak.top + kotak.height }, tinggiKartu);

  return (
    <div className="fixed inset-0 z-[70]" onKeyDown={tombol}>
      <svg className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <mask id="tur-topeng">
            <rect width={vw} height={vh} fill="white" />
            {lubang && <motion.rect initial={false} animate={lubang} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} rx={14} fill="black" />}
          </mask>
        </defs>
        <rect width={vw} height={vh} fill="rgb(16 19 16 / 0.62)" mask="url(#tur-topeng)" />
        {lubang && (
          <motion.rect
            initial={false}
            animate={lubang}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            rx={14}
            fill="none"
            stroke="#b6f23d"
            strokeWidth={2}
          />
        )}
      </svg>

      <motion.div
        ref={kartu}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tur-judul"
        aria-describedby="tur-isi"
        initial={false}
        animate={{ left: pos.left, top: pos.top, opacity: kotak || ke === 0 ? 1 : 0.98 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        style={{ width: pos.lebar }}
        className="absolute rounded-xl border border-garis bg-panel p-5 text-teks shadow-2xl shadow-carbon/60"
      >
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-1 rounded-full transition-all ${i === ke ? 'w-6 bg-lime cetak:bg-isi' : 'w-3 bg-teks/20'}`} />
          ))}
        </div>
        <p className="mt-3 text-[0.75rem] text-redup">
          Langkah {ke + 1} dari {total}
        </p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={ke} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
            <h2 id="tur-judul" className="mt-0.5 text-lg leading-snug font-semibold">{langkah.judul}</h2>
            <p id="tur-isi" className="mt-1.5 text-sm leading-relaxed text-redup">{langkah.isi}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-5 flex items-center gap-2">
          <button type="button" onClick={onLewati} className="mr-auto h-9 rounded-md px-2 text-sm text-redup hover:text-teks">
            Lewati tur
          </button>
          {ke > 0 && (
            <button type="button" onClick={onKembali} className="h-9 rounded-md border border-garis px-3 text-sm hover:bg-teks/5">
              Kembali
            </button>
          )}
          <button
            ref={tombolUtama}
            type="button"
            onClick={onLanjut}
            className="h-9 rounded-md bg-lime px-4 text-sm font-medium text-pitch hover:brightness-105"
          >
            {ke === total - 1 ? 'Selesai' : 'Lanjut'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export function Tur() {
  const aktif = useUi((s) => s.turAktif);
  const selesai = useUi((s) => s.turSelesai);
  const mulaiTur = useUi((s) => s.mulaiTur);
  const akhiriTur = useUi((s) => s.akhiriTur);
  const [ke, setKe] = useState(0);
  const fokusSebelum = useRef(null);
  const lokasi = useLocation();
  const navigasi = useNavigate();
  const tujuan = aktif ? LANGKAH[ke].path : null;

  // pindah ke halaman langkah ini bila belum di sana
  useEffect(() => {
    if (tujuan && lokasi.pathname !== tujuan) navigasi(tujuan);
  }, [tujuan, lokasi.pathname, navigasi]);

  // Kunjungan pertama: mulai otomatis setelah halaman sempat tampil.
  useEffect(() => {
    if (selesai) return undefined;
    const t = setTimeout(() => {
      if (!useUi.getState().turSelesai && !useUi.getState().turAktif) mulaiTur();
    }, 1200);
    return () => clearTimeout(t);
  }, [selesai, mulaiTur]);

  useEffect(() => {
    if (aktif) {
      setKe(0);
      fokusSebelum.current = document.activeElement;
    }
  }, [aktif]);

  const akhiri = useCallback(() => {
    akhiriTur();
    // kembalikan fokus ke elemen sebelum tur (mis. tombol Bantuan)
    requestAnimationFrame(() => fokusSebelum.current?.focus?.({ preventScroll: true }));
  }, [akhiriTur]);

  if (!aktif) return null;
  return createPortal(
    <LapisanTur
      langkah={LANGKAH[ke]}
      siap={lokasi.pathname === LANGKAH[ke].path}
      ke={ke}
      total={LANGKAH.length}
      onLanjut={() => (ke === LANGKAH.length - 1 ? akhiri() : setKe(ke + 1))}
      onKembali={() => setKe(Math.max(0, ke - 1))}
      onLewati={akhiri}
    />,
    document.body,
  );
}
