// true bila pengguna meminta reduced motion di pengaturan sistem (macOS: Pengaturan Sistem →
// Aksesibilitas → Tampilan → Kurangi gerakan). Ikut berubah tanpa reload. Dipakai sebagai pengganti
// useReducedMotion dari Motion, yang di mode dev selalu mencetak peringatan saat preferensi ini aktif.
import { useMedia } from './useMedia.js';

export const useKurangiGerak = () => useMedia('(prefers-reduced-motion: reduce)');
