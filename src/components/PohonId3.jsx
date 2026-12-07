// Kanvas pohon ID3 (React Flow + dagre, kiri → kanan). Dipakai halaman 04 (Playground) dan 05 (pohon tumbuh).
// Struktur, distribusi, entropy, dan kelas datang utuh dari API; komponen ini hanya menata dan menggambar.
//
// Tata letak dihitung SEKALI dari pohon lengkap, lalu `status` menentukan simpul mana yang sudah tampil.
// Jadi saat pohon tumbuh, simpul muncul di posisi akhirnya dan kamera tidak perlu melompat.
//   status: { [id]: 'menunggu' | 'diperiksa' | 'dipilih' | 'daun' }; null = seluruh pohon tampil final.
//   sorot: id simpul langkah sekarang (lime = pilihan/langkah ID3). terpilih: simpul yang diklik pengguna.
//   jalurNyala: daftar id simpul yang menyala berurutan (telusur/simulator); menggantikan jalur ke `terpilih`.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, ReactFlowProvider, Handle, Position, useReactFlow, EdgeLabelRenderer, getSmoothStepPath } from '@xyflow/react';
import '@xyflow/react/dist/base.css';
import { graphlib, layout } from '@dagrejs/dagre';
import { motion } from 'motion/react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { FITUR_INFO, urutkanNilai } from '../lib/fitur.js';
import { angka, persen } from '../lib/format.js';
import { useKurangiGerak } from '../hooks/useKurangiGerak.js';
import { TombolKecil } from './ChartCard.jsx';
import { murni } from './NilaiEntropy.jsx';

const UKURAN = { cabang: { w: 214, h: 92 }, daun: { w: 178, h: 70 } };
const EASE = [0.22, 1, 0.36, 1];
const HANDLE = '!size-1 !min-w-0 !min-h-0 !border-0 !bg-transparent';

function ratakan(pohon) {
  const daftar = [];
  const sisi = [];
  (function jalan(s) {
    daftar.push(s);
    if (s.jenis !== 'cabang') return;
    // dagre menata saudara dari bawah ke atas sesuai urutan masuk: masukkan nilai "terendah" dulu,
    // supaya LEBIH/DOMINAN/UNGGUL tampil paling atas.
    for (const c of urutkanNilai(s.atribut, s.cabang, (x) => x.nilai)) {
      sisi.push({ id: `${s.id}→${c.simpul.id}`, source: s.id, target: c.simpul.id, nilai: c.nilai });
      jalan(c.simpul);
    }
  })(pohon);
  return { daftar, sisi };
}

function tataLetak(daftar, sisi) {
  const g = new graphlib.Graph();
  g.setGraph({ rankdir: 'LR', nodesep: 14, ranksep: 96, marginx: 8, marginy: 8 });
  g.setDefaultEdgeLabel(() => ({}));
  for (const s of daftar) g.setNode(s.id, { width: UKURAN[s.jenis].w, height: UKURAN[s.jenis].h });
  for (const e of sisi) g.setEdge(e.source, e.target);
  layout(g);
  return Object.fromEntries(
    daftar.map((s) => {
      const p = g.node(s.id);
      return [s.id, { x: p.x - UKURAN[s.jenis].w / 2, y: p.y - UKURAN[s.jenis].h / 2 }];
    }),
  );
}

function leluhur(peta, id) {
  const hasil = [];
  for (let k = id; k; k = peta.get(k)?.induk) hasil.push(k);
  return hasil;
}

// ---------------------------------------------------------------- simpul
function PitaKecil({ distribusi, n }) {
  return (
    <span className="flex h-1.5 w-full overflow-hidden rounded-full bg-jalur" aria-hidden="true">
      <span className="h-full bg-bola-menang" style={{ width: n ? `${((distribusi.MENANG ?? 0) / n) * 100}%` : 0 }} />
      <span className="h-full bg-bola-tidak" style={{ width: n ? `${((distribusi.TIDAK ?? 0) / n) * 100}%` : 0 }} />
    </span>
  );
}

function Simpul({ data }) {
  const { simpul: s, status, sorot, terpilih, disorot, onPilih, durasi } = data;
  const menunggu = status === 'menunggu';
  const final = status === 'dipilih' || status === 'daun';
  const ukuran = UKURAN[s.jenis];
  const label = s.kedalaman === 0 ? 'Akar' : `Level ${s.kedalaman}`;

  const cincin = sorot
    ? 'border-lime ring-2 ring-lime/40 cetak:border-isi cetak:ring-isi/40'
    : terpilih
      ? 'border-teks ring-2 ring-teks/25'
      : disorot
        ? 'border-teks/50'
        : menunggu
          ? 'border-dashed border-garis'
          : 'border-garis';

  let isi;
  if (menunggu) {
    isi = (
      <>
        <span className="text-[0.68rem] text-redup">{label}</span>
        <span className="text-[0.8rem] text-redup">belum diperiksa</span>
        <span className="angka text-[0.7rem] text-redup">n = {s.n}</span>
      </>
    );
  } else if (s.jenis === 'daun' && final) {
    isi = (
      <>
        <span className="flex items-center justify-between gap-2">
          <span
            className={`rounded px-1.5 py-0.5 text-[0.74rem] font-semibold ${
              s.kelas === 'MENANG' ? 'bg-bola-menang text-bola-menang-teks' : 'bg-bola-tidak text-bola-tidak-teks'
            }`}
          >
            {s.kelas}
          </span>
          <span className="angka text-[0.7rem] text-redup">{s.n ? persen(s.keyakinan, 1) : 'kosong'}</span>
        </span>
        <PitaKecil distribusi={s.distribusi} n={s.n} />
        <span className="angka text-[0.68rem] text-redup">
          {s.distribusi.MENANG ?? 0} : {s.distribusi.TIDAK ?? 0}
        </span>
      </>
    );
  } else {
    isi = (
      <>
        <span className="text-[0.68rem] text-redup">{label}</span>
        <span className="text-[0.8rem] leading-tight font-medium">
          {status === 'dipilih' ? FITUR_INFO[s.atribut]?.pertanyaan : s.jenis === 'daun' ? 'Jadi daun?' : 'Pertanyaan apa?'}
        </span>
        <PitaKecil distribusi={s.distribusi} n={s.n} />
        <span className="angka flex justify-between text-[0.68rem] text-redup">
          <span>n = {s.n}</span>
          <span>{murni(s.n, s.entropy) ? 'murni' : `H = ${angka(s.entropy, 3)}`}</span>
        </span>
      </>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.86 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: durasi, ease: EASE }}
      style={{ width: ukuran.w, height: ukuran.h }}
      className={`relative rounded-lg border bg-panel text-teks transition-[border-color,box-shadow] duration-200 ${cincin}`}
    >
      <Handle type="target" position={Position.Left} isConnectable={false} className={HANDLE} />
      <button
        type="button"
        onClick={() => onPilih?.(s.id)}
        disabled={!onPilih}
        aria-pressed={terpilih}
        aria-label={`${label}${s.jalur?.length ? ` (${s.jalur.map((j) => `${j.atribut} ${j.nilai}`).join(', ')})` : ''}: ${
          s.jenis === 'daun' && final ? `daun ${s.kelas}` : status === 'dipilih' ? `bertanya ${s.atribut}` : 'belum selesai'
        }, ${s.n} baris`}
        className="nodrag nopan flex h-full w-full flex-col justify-center gap-1 rounded-lg px-3 py-2 text-left disabled:cursor-default"
      >
        {isi}
      </button>
      {s.jenis === 'cabang' && <Handle type="source" position={Position.Right} isConnectable={false} className={HANDLE} />}
    </motion.div>
  );
}
const JENIS_SIMPUL = { simpul: Simpul };

// ---------------------------------------------------------------- garis cabang (tergambar: pathLength)
const BATANG = 28;
function GarisCabang({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data }) {
  const [jalur] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, centerX: sourceX + BATANG, borderRadius: 6 });
  const { aktif, durasi } = data;
  return (
    <>
      <motion.path
        d={jalur}
        fill="none"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: aktif ? 1 : 0.55 }}
        transition={{ pathLength: { duration: durasi * 1.4, ease: EASE }, opacity: { duration: 0.2 } }}
        style={{ stroke: aktif ? 'var(--teks)' : 'var(--teks-redup)', strokeWidth: aktif ? 2 : 1.25 }}
      />
      <EdgeLabelRenderer>
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: durasi, duration: 0.2 }}
          className={`angka pointer-events-none absolute rounded bg-latar px-1 text-[0.66rem] leading-4 ${aktif ? 'font-medium text-teks' : 'text-redup'}`}
          style={{ transform: `translate(-50%, -50%) translate(${(sourceX + BATANG + targetX) / 2 + 4}px, ${targetY}px)` }}
        >
          {data.nilai}
        </motion.span>
      </EdgeLabelRenderer>
    </>
  );
}
const JENIS_GARIS = { cabang: GarisCabang };

// ---------------------------------------------------------------- kanvas
// Zoom paling kecil yang masih terbaca. Pohon yang lebih besar dibuka dengan akar di tepi kiri pada ZOOM_AWAL;
// tombol "Tampilkan seluruh pohon" tetap memperlihatkan semuanya.
const ZOOM_TERBACA = 0.5;
const ZOOM_AWAL = 0.8;

function Kanvas({ nodes, edges, batasSemua, kotakAkar, ikutiPosisi, versi, wadah }) {
  const { setViewport, setCenter, getZoom, getViewport, zoomIn, zoomOut } = useReactFlow();
  const kurangiGerak = useKurangiGerak();
  const durasi = kurangiGerak ? 0 : 450;

  // Pas-kan kotak ke kanvas tanpa memperbesar lebih dari 1× (pohon kecil tidak jadi raksasa).
  const zoomUntuk = useCallback(
    (batas) => {
      const el = wadah.current;
      if (!el) return 1;
      return Math.min((el.clientWidth - 48) / batas.width, (el.clientHeight - 48) / batas.height, 1);
    },
    [wadah],
  );
  const tampilkan = useCallback(
    (batas, durasiAnimasi) => {
      const el = wadah.current;
      if (!el || !el.clientWidth) return;
      const z = zoomUntuk(batas);
      setViewport(
        { x: el.clientWidth / 2 - (batas.x + batas.width / 2) * z, y: el.clientHeight / 2 - (batas.y + batas.height / 2) * z, zoom: z },
        { duration: durasiAnimasi },
      );
    },
    [wadah, setViewport, zoomUntuk],
  );

  // Pohon baru: tampilkan seluruhnya; kalau jadi terlalu kecil untuk dibaca, mulai dari akarnya.
  // `siap` menahan kamera-ikuti sampai tampilan awal ini terpasang (kalau tidak, ia membaca viewport bawaan).
  const siap = useRef(false);
  const [versiSiap, setVersiSiap] = useState(0);
  useEffect(() => {
    siap.current = false;
    const id = requestAnimationFrame(() => {
      const el = wadah.current;
      if (!el || !el.clientWidth) return;
      if (zoomUntuk(batasSemua) >= ZOOM_TERBACA) tampilkan(batasSemua, 0);
      else setViewport({ x: 32 - kotakAkar.x * ZOOM_AWAL, y: el.clientHeight / 2 - (kotakAkar.y + kotakAkar.h / 2) * ZOOM_AWAL, zoom: ZOOM_AWAL });
      siap.current = true;
      setVersiSiap((v) => v + 1);
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versi]);

  // Kamera mengikuti simpul langkah sekarang. Pohon besar: selalu ke tengah (zoom terbaca).
  // Pohon kecil: hanya bergeser bila simpulnya keluar layar (mis. di ponsel), zoom tetap.
  const terakhir = useRef(null);
  useEffect(() => {
    if (!ikutiPosisi || !siap.current) return;
    const kunci = `${ikutiPosisi.x},${ikutiPosisi.y}`;
    if (terakhir.current === kunci) return;
    terakhir.current = kunci;
    if (ikutiPosisi.besar) {
      setCenter(ikutiPosisi.x, ikutiPosisi.y, { zoom: Math.max(getZoom(), 0.75), duration: durasi });
      return;
    }
    const el = wadah.current;
    if (!el) return;
    const { x: vx, y: vy, zoom } = getViewport();
    // kotak simpul di layar; geser hanya bila tidak utuh terlihat
    const kiri = (ikutiPosisi.x - ikutiPosisi.w / 2) * zoom + vx;
    const atas = (ikutiPosisi.y - ikutiPosisi.h / 2) * zoom + vy;
    const utuh = kiri >= 0 && atas >= 0 && kiri + ikutiPosisi.w * zoom <= el.clientWidth && atas + ikutiPosisi.h * zoom <= el.clientHeight;
    if (!utuh) {
      setCenter(ikutiPosisi.x, ikutiPosisi.y, { zoom, duration: durasi });
    }
  }, [ikutiPosisi, setCenter, getZoom, getViewport, durasi, wadah, versiSiap]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={JENIS_SIMPUL}
      edgeTypes={JENIS_GARIS}
      minZoom={0.08}
      maxZoom={1.6}
      nodesDraggable={false}
      nodesConnectable={false}
      nodesFocusable={false}
      edgesFocusable={false}
      elementsSelectable={false}
      zoomOnScroll={false}
      zoomOnDoubleClick={false}
      panOnScroll={false}
      preventScrolling={false}
      aria-label="Diagram pohon keputusan ID3"
    >
      <div className="absolute top-3 left-3 z-10 flex gap-1" data-ekspor-abaikan="ya">
        <TombolKecil onClick={() => zoomIn({ duration: kurangiGerak ? 0 : 200 })} aria-label="Perbesar">
          <ZoomIn className="size-3.5" aria-hidden="true" />
        </TombolKecil>
        <TombolKecil onClick={() => zoomOut({ duration: kurangiGerak ? 0 : 200 })} aria-label="Perkecil">
          <ZoomOut className="size-3.5" aria-hidden="true" />
        </TombolKecil>
        <TombolKecil onClick={() => tampilkan(batasSemua, durasi)} aria-label="Tampilkan seluruh pohon">
          <Maximize2 className="size-3.5" aria-hidden="true" />
        </TombolKecil>
      </div>
    </ReactFlow>
  );
}

export function PohonId3({ pohon, status = null, sorot = null, terpilih = null, jalurNyala = null, onPilih, tinggi = 520, kecepatan = 1, ikuti = false }) {
  const kurangiGerak = useKurangiGerak();
  const durasi = kurangiGerak ? 0 : 0.35 / kecepatan;

  const { daftar, sisi, posisi, peta, batasSemua, kotakAkar } = useMemo(() => {
    const { daftar, sisi } = ratakan(pohon);
    const posisi = tataLetak(daftar, sisi);
    const peta = new Map(daftar.map((s) => [s.id, { simpul: s, induk: null }]));
    for (const e of sisi) peta.get(e.target).induk = e.source;
    const batasDari = (kumpulan) => {
      const xs = kumpulan.flatMap((s) => [posisi[s.id].x, posisi[s.id].x + UKURAN[s.jenis].w]);
      const ys = kumpulan.flatMap((s) => [posisi[s.id].y, posisi[s.id].y + UKURAN[s.jenis].h]);
      return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
    };
    return { daftar, sisi, posisi, peta, batasSemua: batasDari(daftar), kotakAkar: { ...posisi[pohon.id], h: UKURAN[pohon.jenis].h } };
  }, [pohon]);
  const wadah = useRef(null);

  const statusDari = (id) => (status ? status[id] : peta.get(id).simpul.jenis === 'cabang' ? 'dipilih' : 'daun');
  const jalurSorot = useMemo(() => new Set(jalurNyala ?? (terpilih ? leluhur(peta, terpilih) : [])), [peta, terpilih, jalurNyala]);

  const nodes = daftar
    .filter((s) => statusDari(s.id))
    .map((s) => ({
      id: s.id,
      type: 'simpul',
      position: posisi[s.id],
      width: UKURAN[s.jenis].w,
      height: UKURAN[s.jenis].h,
      draggable: false,
      selectable: false,
      data: {
        simpul: s,
        status: statusDari(s.id),
        sorot: s.id === sorot,
        terpilih: s.id === terpilih,
        disorot: jalurSorot.has(s.id),
        onPilih,
        durasi,
      },
    }));
  const tampil = new Set(nodes.map((n) => n.id));
  const edges = sisi
    .filter((e) => tampil.has(e.source) && tampil.has(e.target))
    .map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: 'cabang',
      data: { nilai: e.nilai, aktif: jalurSorot.has(e.source) && jalurSorot.has(e.target), durasi },
    }));

  const besar = daftar.length > 20;
  const ikutiPosisi =
    ikuti && sorot && posisi[sorot]
      ? (() => {
          const { w, h } = UKURAN[peta.get(sorot).simpul.jenis];
          return { x: posisi[sorot].x + w / 2, y: posisi[sorot].y + h / 2, w, h, besar };
        })()
      : null;

  return (
    <div ref={wadah} className="pohon-id3 relative w-full overflow-hidden rounded-lg border border-garis bg-latar/40" style={{ height: tinggi }}>
      <ReactFlowProvider>
        <Kanvas nodes={nodes} edges={edges} batasSemua={batasSemua} kotakAkar={kotakAkar} ikutiPosisi={ikutiPosisi} versi={pohon} wadah={wadah} />
      </ReactFlowProvider>
    </div>
  );
}
