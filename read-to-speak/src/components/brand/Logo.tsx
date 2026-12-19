import Link from "next/link";

/**
 * The Read to Speak mark: an open book inside a speech bubble (reading turns into speaking).
 * Drawn with the theme's accent, so it follows light and dark mode.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <path d="M8 3h16a5 5 0 0 1 5 5v11a5 5 0 0 1-5 5h-7.2l-5.6 4.6c-.7.6-1.7.1-1.7-.8V24H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z" fill="var(--accent)" />
      <path d="M16 10.4c-1.7-1.3-4-1.9-6.6-1.7v9.2c2.6-.2 4.9.4 6.6 1.7 1.7-1.3 4-1.9 6.6-1.7V8.7c-2.6-.2-4.9.4-6.6 1.7z" fill="var(--accent-ink)" />
      <path d="M16 10.4v9.2" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/** The logo with the name, linking home. */
export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg" aria-label="اقرأ لتتكلم، الصفحة الرئيسية">
      <LogoMark />
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-lg font-bold">اقرأ لتتكلم</span>
          <span className="en block text-[0.7rem] font-semibold tracking-wide text-muted">READ TO SPEAK</span>
        </span>
      )}
    </Link>
  );
}
