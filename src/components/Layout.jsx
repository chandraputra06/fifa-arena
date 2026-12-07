import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { cariHalaman } from '../halaman.js';
import { Sidebar } from './Sidebar.jsx';
import { DrawerMenu } from './DrawerMenu.jsx';
import { Topbar } from './Topbar.jsx';
import { PageTransition } from './PageTransition.jsx';
import { PaletPerintah } from './PaletPerintah.jsx';
import { Glosarium } from './Glosarium.jsx';
import { Tur } from './Tur.jsx';

export function Layout() {
  const { pathname } = useLocation();
  const halaman = cariHalaman(pathname);
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  useEffect(() => {
    document.title = halaman && halaman.path !== '/' ? `${halaman.nama} | FIFA ARENA` : 'FIFA ARENA';
  }, [halaman]);

  // Drawer ditutup otomatis bila layar melebar ke ukuran desktop.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const tutup = (e) => e.matches && setMenuTerbuka(false);
    mq.addEventListener('change', tutup);
    return () => mq.removeEventListener('change', tutup);
  }, []);

  return (
    <div className="min-h-dvh bg-latar text-teks">
      <a
        href="#konten"
        className="fixed top-3 left-3 z-[60] -translate-y-20 rounded-md bg-lime px-4 py-2 font-medium text-pitch focus:translate-y-0"
      >
        Lompat ke konten
      </a>

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 lg:block">
        <Sidebar grup="desktop" />
      </aside>
      <DrawerMenu terbuka={menuTerbuka} setTerbuka={setMenuTerbuka} />
      <PaletPerintah />
      <Glosarium />
      <Tur />

      <div className="lg:pl-64">
        <Topbar halaman={halaman} onBukaMenu={() => setMenuTerbuka(true)} />
        <main id="konten" tabIndex={-1} className="mx-auto max-w-[1240px] px-5 pt-10 pb-20 outline-none sm:px-8 lg:px-12 lg:pt-14">
          <PageTransition />
        </main>
      </div>
    </div>
  );
}
