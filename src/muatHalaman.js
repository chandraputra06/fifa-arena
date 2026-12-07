// Code splitting: setiap halaman jadi chunk tersendiri, diunduh saat pertama dibuka.
// `pramuat(path)` dipanggil saat menu disorot/difokus supaya chunk sudah siap sebelum diklik.
import { lazy } from 'react';
import { HALAMAN } from './halaman.js';

const SIAP = {
  '/': () => import('./pages/Beranda.jsx'),
  '/data': () => import('./pages/KasusData.jsx'),
  '/entropy': () => import('./pages/EntropyGain.jsx'),
  '/playground': () => import('./pages/Playground.jsx'),
  '/pohon': () => import('./pages/PohonAsli.jsx'),
  '/aturan': () => import('./pages/AturanTelusur.jsx'),
  '/evaluasi': () => import('./pages/Evaluasi.jsx'),
};

const IMPOR = Object.fromEntries(HALAMAN.map((h) => [h.path, SIAP[h.path]]));

export const HALAMAN_LAZY = Object.fromEntries(Object.entries(IMPOR).map(([path, impor]) => [path, lazy(impor)]));

const sudah = new Set();
export function pramuat(path) {
  if (!IMPOR[path] || sudah.has(path)) return;
  sudah.add(path);
  IMPOR[path]().catch(() => sudah.delete(path)); // gagal (mis. offline) → boleh dicoba lagi
}
