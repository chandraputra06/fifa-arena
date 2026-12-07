import { useEffect, useState } from 'react';

// Debounce: nilai baru dipakai setelah pengguna berhenti mengubahnya selama `ms`.
export function useTertunda(nilai, ms = 150) {
  const [tertunda, setTertunda] = useState(nilai);
  useEffect(() => {
    const t = setTimeout(() => setTertunda(nilai), ms);
    return () => clearTimeout(t);
  }, [nilai, ms]);
  return tertunda;
}
