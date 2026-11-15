export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-hidden>
      <rect x="4" y="4" width="120" height="120" rx="28" fill="var(--primary)" />
      <path d="M64 24 104 58H24Z" fill="var(--on-dark)" /><rect x="34" y="58" width="60" height="44" fill="var(--on-dark)" />
      <rect x="44" y="84" width="9" height="14" fill="var(--primary)" /><rect x="58" y="74" width="9" height="24" fill="var(--primary)" /><rect x="72" y="64" width="9" height="34" fill="var(--primary)" />
    </svg>
  );
}
