"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Icon } from "@/components/ui/Icon";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useHydrated, usePracticeStats } from "@/hooks/use-progress";

/** The public site's main links. */
export const SITE_LINKS = [
  { href: "/method", label: "طريقة التعلّم" },
  { href: "/levels", label: "المستويات" },
  { href: "/placement", label: "تحديد المستوى" },
  { href: "/free", label: "الدروس المجانية" },
  { href: "/pricing", label: "الأسعار" },
  { href: "/faq", label: "الأسئلة الشائعة" },
] as const;

/** A learner who has started sees "my dashboard"; a visitor sees "start free". */
function PrimaryAction({ firstLessonId, className = "" }: { firstLessonId: string | null; className?: string }) {
  const hydrated = useHydrated();
  const { lessonsStarted, xp } = usePracticeStats();
  if (hydrated && (lessonsStarted > 0 || xp > 0)) {
    return (
      <Link href="/dashboard" className={`btn btn-primary btn-sm ${className}`}>
        <Icon name="dashboard" className="h-4 w-4" />
        لوحتي
      </Link>
    );
  }
  return (
    <Link href={firstLessonId ? `/lesson/${firstLessonId}` : "/free"} className={`btn btn-primary btn-sm ${className}`}>
      ابدأ مجانًا
    </Link>
  );
}

function SignIn({ className = "" }: { className?: string }) {
  const user = useAuthUser();
  if (user === undefined) return null;
  if (user)
    return (
      <Link href="/me" className={`btn btn-ghost btn-sm ${className}`}>
        <Icon name="user" className="h-4 w-4" />
        حسابي
      </Link>
    );
  return (
    <Link href="/signin?next=%2Fdashboard" className={`btn btn-ghost btn-sm ${className}`}>
      تسجيل الدخول
    </Link>
  );
}

type HeaderProps = { accounts: boolean; firstLessonId: string | null };

export function SiteHeader(props: HeaderProps) {
  return <SiteHeaderView {...props} pathname={usePathname() ?? ""} />;
}

/** The same header before the address is known (inside Suspense on dynamic pages). */
export function SiteHeaderFallback(props: HeaderProps) {
  return <SiteHeaderView {...props} pathname="" />;
}

function SiteHeaderView({ accounts, firstLessonId, pathname }: HeaderProps & { pathname: string }) {
  const [open, setOpen] = useState(false);

  // Close the phone menu when the page changes or Escape is pressed.
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="print:hidden sticky top-0 z-30 border-b border-line bg-ground/85 backdrop-blur supports-[backdrop-filter]:bg-ground/75">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
        <Logo />
        <nav aria-label="روابط الموقع" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {SITE_LINKS.map((l) => {
              const active = pathname === l.href || pathname?.startsWith(`${l.href}/`);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold transition-colors ${active ? "text-accent-strong" : "text-muted hover:bg-surface-2 hover:text-ink"}`}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-1">
          {accounts && <SignIn className="hidden sm:inline-flex" />}
          <ThemeToggle />
          <PrimaryAction firstLessonId={firstLessonId} className="hidden sm:inline-flex" />
          <button
            type="button"
            className="btn btn-ghost btn-sm lg:hidden"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? "x" : "menu"} />
            <span className="sr-only">{open ? "أغلق القائمة" : "افتح القائمة"}</span>
          </button>
        </div>
      </div>
      {open && (
        <div id="site-menu" className="border-t border-line bg-surface lg:hidden">
          <nav aria-label="روابط الموقع" className="mx-auto max-w-6xl px-4 py-3">
            <ul className="grid gap-1">
              {SITE_LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={pathname === l.href ? "page" : undefined}
                    className="flex min-h-12 items-center justify-between rounded-xl px-3 font-semibold hover:bg-surface-2 aria-[current=page]:text-accent-strong"
                  >
                    {l.label}
                    <Icon name="next" className="h-4 w-4 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
              <PrimaryAction firstLessonId={firstLessonId} className="flex-1 btn-lg" />
              {accounts && <SignIn className="flex-1 btn-lg btn-secondary" />}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
