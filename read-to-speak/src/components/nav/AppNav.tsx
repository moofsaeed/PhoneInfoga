"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useHydrated, usePracticeStats } from "@/hooks/use-progress";

type NavItem = { href: string; label: string; icon: IconName; match?: (p: string) => boolean };

/** The learner's sections. Only sections that work are listed. */
const MAIN: NavItem[] = [
  { href: "/dashboard", label: "لوحة التحكم", icon: "dashboard" },
  { href: "/lessons", label: "الدروس", icon: "book", match: (p) => p.startsWith("/lessons") || p.startsWith("/lesson/") },
  { href: "/review", label: "مراجعة الكلمات", icon: "cards" },
  { href: "/tests", label: "اختباراتي", icon: "tests", match: (p) => p.startsWith("/tests") || p.startsWith("/test/") || p.startsWith("/placement") },
  { href: "/achievements", label: "إنجازاتي", icon: "trophy" },
];
const SECONDARY: NavItem[] = [
  { href: "/settings", label: "الإعدادات", icon: "settings" },
  { href: "/help", label: "المساعدة", icon: "help" },
];
/** Phones: four tabs and "more". */
const TABS: NavItem[] = [
  { href: "/dashboard", label: "لوحتي", icon: "dashboard" },
  MAIN[1],
  { href: "/review", label: "المراجعة", icon: "cards" },
  { href: "/tests", label: "اختباراتي", icon: "tests", match: MAIN[3].match },
];

const isActive = (item: NavItem, pathname: string) => (item.match ? item.match(pathname) : pathname === item.href || pathname.startsWith(`${item.href}/`));

function DueBadge() {
  const hydrated = useHydrated();
  const { due } = usePracticeStats();
  if (!hydrated || due.length === 0) return null;
  return (
    <span className="en absolute -top-1.5 -end-2 min-w-5 rounded-full bg-highlight px-1.5 text-center text-[0.7rem] font-bold leading-5 text-highlight-ink">
      {due.length > 99 ? "99+" : due.length}
      <span className="sr-only"> كلمات للمراجعة</span>
    </span>
  );
}

function StreakChip() {
  const hydrated = useHydrated();
  const { streak } = usePracticeStats();
  if (!hydrated) return <span className="inline-block h-8 w-14" aria-hidden="true" />;
  return (
    <Link href="/achievements" className={`badge min-h-11 px-3 text-sm ${streak ? "badge-highlight" : ""}`} aria-label={`سلسلة الأيام: ${streak}`}>
      <Icon name="flame" className="h-4 w-4" />
      <span className="en">{streak}</span>
    </Link>
  );
}

function AccountItem({ pathname, accounts }: { pathname: string; accounts: boolean }) {
  const user = useAuthUser();
  if (!accounts || user === undefined) return null;
  const item: NavItem = user ? { href: "/me", label: "حسابي", icon: "user" } : { href: `/signin?next=${encodeURIComponent(pathname || "/dashboard")}`, label: "تسجيل الدخول", icon: "user" };
  return <SideLink item={item} active={pathname === "/me"} />;
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${
        active ? "bg-accent-soft text-accent-strong" : "text-muted hover:bg-surface-2 hover:text-ink"
      }`}
    >
      <span className="relative">
        <Icon name={item.icon} className="h-5 w-5" />
        {item.href === "/review" && <DueBadge />}
      </span>
      {item.label}
    </Link>
  );
}

type Props = { accounts: boolean };

export function AppNav(props: Props) {
  return <AppNavView {...props} pathname={usePathname() ?? ""} />;
}
export function AppNavFallback(props: Props) {
  return <AppNavView {...props} pathname="" />;
}

function AppNavView({ accounts, pathname }: Props & { pathname: string }) {
  const [more, setMore] = useState(false);
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setMore(false);
  }
  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [more]);

  const moreItems = [MAIN[4], ...SECONDARY, { href: "/placement", label: "اختبار تحديد المستوى", icon: "target" as const }, { href: "/", label: "الموقع الرئيسي", icon: "home" as const }];

  return (
    <>
      {/* Desktop: sidebar */}
      <aside className="print:hidden fixed inset-y-0 start-0 z-30 hidden w-64 flex-col border-e border-line bg-surface px-3 py-4 lg:flex" aria-label="أقسام التعلّم">
        <div className="px-2">
          <Logo href="/dashboard" />
        </div>
        <nav aria-label="أقسام التعلّم" className="mt-6 flex-1">
          <ul className="space-y-1">
            {MAIN.map((item) => (
              <li key={item.href}>
                <SideLink item={item} active={isActive(item, pathname)} />
              </li>
            ))}
          </ul>
          <p className="mt-6 px-3 text-xs font-bold text-muted">أدوات</p>
          <ul className="mt-1 space-y-1">
            <li>
              <SideLink item={{ href: "/placement", label: "تحديد المستوى", icon: "target" }} active={pathname.startsWith("/placement")} />
            </li>
            {SECONDARY.map((item) => (
              <li key={item.href}>
                <SideLink item={item} active={isActive(item, pathname)} />
              </li>
            ))}
            <li>
              <AccountItem pathname={pathname} accounts={accounts} />
            </li>
          </ul>
        </nav>
        <div className="flex items-center justify-between border-t border-line px-1 pt-3">
          <StreakChip />
          <ThemeToggle />
        </div>
      </aside>

      {/* Phones and tablets: top bar */}
      <header className="print:hidden sticky top-0 z-30 border-b border-line bg-ground/85 backdrop-blur supports-[backdrop-filter]:bg-ground/75 lg:hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-1.5">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-1">
            <StreakChip />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Phones and tablets: bottom tabs */}
      <nav aria-label="التبويبات الرئيسية" className="print:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {more && (
          <div id="more-menu" className="border-b border-line px-4 py-3">
            <ul className="mx-auto grid max-w-md grid-cols-2 gap-2">
              {moreItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item, pathname) && item.href !== "/" ? "page" : undefined}
                    className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold aria-[current=page]:border-accent aria-[current=page]:text-accent-strong"
                  >
                    <Icon name={item.icon} className="h-5 w-5 text-muted" />
                    {item.label}
                  </Link>
                </li>
              ))}
              {accounts && <MoreAccount pathname={pathname} />}
            </ul>
          </div>
        )}
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {TABS.map((t) => {
            const active = isActive(t, pathname);
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[0.72rem] font-semibold ${active ? "text-accent-strong" : "text-muted"}`}
                >
                  <span className={`relative grid h-8 w-12 place-items-center rounded-full transition-colors ${active ? "bg-accent-soft" : ""}`}>
                    <Icon name={t.icon} className="h-[1.35rem] w-[1.35rem]" />
                    {t.href === "/review" && <DueBadge />}
                  </span>
                  {t.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              aria-expanded={more}
              aria-controls="more-menu"
              onClick={() => setMore((v) => !v)}
              className={`flex min-h-16 w-full flex-col items-center justify-center gap-0.5 text-[0.72rem] font-semibold ${more ? "text-accent-strong" : "text-muted"}`}
            >
              <span className={`grid h-8 w-12 place-items-center rounded-full ${more ? "bg-accent-soft" : ""}`}>
                <Icon name={more ? "x" : "menu"} className="h-[1.35rem] w-[1.35rem]" />
              </span>
              المزيد
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}

function MoreAccount({ pathname }: { pathname: string }) {
  const user = useAuthUser();
  if (user === undefined) return null;
  const href = user ? "/me" : `/signin?next=${encodeURIComponent(pathname || "/dashboard")}`;
  return (
    <li>
      <Link href={href} className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold">
        <Icon name="user" className="h-5 w-5 text-muted" />
        {user ? "حسابي" : "تسجيل الدخول"}
      </Link>
    </li>
  );
}
