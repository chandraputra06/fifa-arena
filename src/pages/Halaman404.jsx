import { Link, useLocation } from 'react-router';

export default function Halaman404() {
  const { pathname } = useLocation();
  return (
    <header>
      <h1 className="text-[2.5rem] leading-tight font-semibold tracking-tight">Halaman ini tidak ada.</h1>
      <p className="mt-4 text-lg text-redup">
        Alamat <span className="angka text-teks">{pathname}</span> tidak cocok dengan halaman mana pun. Pilih halaman dari menu,
        atau kembali ke Ringkasan.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex h-11 items-center rounded-md bg-lime px-5 font-medium text-pitch hover:bg-lime/90"
      >
        Kembali ke Ringkasan
      </Link>
    </header>
  );
}
