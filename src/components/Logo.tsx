export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <path
        d="M32 12c8 10 14 17 14 25a14 14 0 0 1-28 0c0-8 6-15 14-25z"
        className="fill-primary-foreground"
      />
      <path
        d="M32 46c0-8 3-12 9-14-1 7-3 11-9 14zm0 0c0-6-2-9-7-11 1 6 2 9 7 11z"
        className="fill-primary"
      />
    </svg>
  );
}
