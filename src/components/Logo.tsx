import Link from "next/link";

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="bu-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3563F5" />
          <stop offset="100%" stopColor="#7657E8" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#bu-grad)" />
      <path d="M11 27V13h7.2c3 0 4.9 1.4 4.9 3.7 0 1.6-.9 2.7-2.4 3.2 1.8.4 2.9 1.7 2.9 3.5 0 2.4-1.9 3.6-5 3.6H11z" fill="#fff" />
      <path d="M23 13h4.5c0 3.2 1.7 5.4 4.5 5.4V23c-3.6 0-6.6-1.7-9-4.7V13z" fill="#fff" opacity=".85" />
    </svg>
  );
}

export default function Logo({ href = "/", dark = false, compact = false }: { href?: string; dark?: boolean; compact?: boolean }) {
  return (
    <Link href={href} className={"group inline-flex shrink-0 items-center " + (compact ? "gap-1.5" : "gap-2.5")} aria-label="BANCO UNITED">
      <LogoMark size={compact ? 26 : 34} />
      <span
        className={
          "whitespace-nowrap font-extrabold leading-none tracking-tight " +
          (compact ? "text-[13px] " : "text-[16px] ") +
          (dark ? "text-white" : "")
        }
      >
        BANCO UNITED
      </span>
    </Link>
  );
}
