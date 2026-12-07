// Logo Kinetic FA: monogram F dan A miring + wordmark "FIFA ARENA".
export function SimbolFA({ className = 'h-7 w-auto', warna = 'currentColor' }) {
  return (
    <svg viewBox="0 0 116 100" className={className} fill={warna} aria-hidden="true">
      <polygon points="28,10 52,10 34,90 10,90" />
      <polygon points="56,10 106,10 88,90 64,90 77,32 51,32" />
      <polygon points="46,44 69,44 64,64 41,64" />
    </svg>
  );
}

export function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <SimbolFA className="h-7 w-auto text-lime" />
      <span className="text-[1.15rem] leading-none tracking-tight">
        <span className="font-bold text-offwhite">FIFA</span>
        <span className="font-light text-lime"> ARENA</span>
      </span>
    </span>
  );
}
