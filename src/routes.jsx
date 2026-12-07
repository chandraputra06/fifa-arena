import { createBrowserRouter, useRouteError } from 'react-router';
import { Layout } from './components/Layout.jsx';
import { HALAMAN } from './halaman.js';
import { HALAMAN_LAZY } from './muatHalaman.js';
import Halaman404 from './pages/Halaman404.jsx';

function GalatRute() {
  const galat = useRouteError();
  console.error(galat);
  return (
    <div className="mx-auto max-w-xl px-6 py-24">
      <h1 className="text-3xl font-semibold">Halaman gagal ditampilkan.</h1>
      <p className="mt-3 text-redup">Muat ulang halaman. Kalau masih gagal, cek pesan galat di Terminal tempat `npm run dev` berjalan.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-8 inline-flex h-11 items-center rounded-md bg-lime px-5 font-medium text-pitch"
      >
        Muat ulang
      </button>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    errorElement: <GalatRute />,
    children: [
      // Setiap halaman dimuat malas (React.lazy); fallback skeleton ada di PageTransition.
      ...HALAMAN.map((h) => {
        const Halaman = HALAMAN_LAZY[h.path];
        return h.path === '/' ? { index: true, element: <Halaman /> } : { path: h.path.slice(1), element: <Halaman /> };
      }),
      { path: '*', element: <Halaman404 /> },
    ],
  },
]);
