// Klien API. Frontend hanya mengambil dan menampilkan hasil; semua hitungan ada di backend.

export class GalatApi extends Error {
  constructor(pesan, status = 0) {
    super(pesan);
    this.status = status;
  }
}

export async function ambilJson(path, opsi) {
  let res;
  try {
    res = await fetch(path, opsi);
  } catch {
    throw new GalatApi('Server API tidak bisa dihubungi. Pastikan `npm run dev` masih berjalan di Terminal.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new GalatApi(body?.error ?? `Permintaan ke ${path} gagal (status ${res.status}).`, res.status);
  return body;
}
