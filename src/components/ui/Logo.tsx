import Link from "next/link";

/** Edgefall mark: a hex rim with one marble tipping over the edge. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <radialGradient id="lm-o" cx=".36" cy=".3" r=".8">
          <stop offset="0" stopColor="#6a7184" />
          <stop offset=".35" stopColor="#23262f" />
          <stop offset="1" stopColor="#040406" />
        </radialGradient>
        <radialGradient id="lm-p" cx=".36" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".6" stopColor="#e3ddd1" />
          <stop offset="1" stopColor="#a89f90" />
        </radialGradient>
      </defs>
      <path
        d="M9 4.5h14l7 11.5-7 11.5H9L2 16z"
        fill="none"
        stroke="currentColor"
        strokeOpacity=".9"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12.5" cy="16" r="4.2" fill="url(#lm-p)" />
      <circle cx="21" cy="11" r="4.2" fill="url(#lm-o)" stroke="#0a0b0f" strokeWidth="1" />
      <circle cx="28.4" cy="24.6" r="2.6" fill="#ff6a3d" />
    </svg>
  );
}

export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5 rounded-lg text-fg" aria-label="Edgefall home">
      <LogoMark />
      {!compact && <span className="display text-[1.35rem] font-semibold leading-none tracking-tight">Edgefall</span>}
    </Link>
  );
}
