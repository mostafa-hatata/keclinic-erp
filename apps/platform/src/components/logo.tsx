export function Logo({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 font-bold text-ink">
      <svg viewBox="0 0 64 64" className="size-8" aria-hidden>
        <rect width="64" height="64" rx="16" className="fill-brand-600" />
        <path d="M27 16h10v11h11v10H37v11H27V37H16V27h11z" fill="#fff" />
      </svg>
      <span className="text-lg tracking-tight">{name}</span>
    </span>
  );
}
