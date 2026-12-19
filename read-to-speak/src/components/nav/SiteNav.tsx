"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useHydrated, usePracticeStats } from "@/hooks/use-progress";

const TABS = [
  { href: "/", label: "الرئيسية", icon: "home" },
  { href: "/lessons", label: "الدروس", icon: "book" },
  { href: "/review", label: "المراجعة", icon: "cards" },
  { href: "/progress", label: "تقدّمي", icon: "chart" },
] as const;

function isActive(pathname: string, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  if (href === "/lessons") return pathname.startsWith("/lessons") || pathname.startsWith("/lesson/");
  return pathname.startsWith(href);
}

function DueBadge() {
  const hydrated = useHydrated();
  const { due } = usePracticeStats();
  if (!hydrated || due.length === 0) return null;
  return (
    <span className="en absolute -top-1 -end-2 min-w-5 rounded-full bg-accent px-1.5 text-center text-xs font-bold leading-5 text-accent-ink">
      {due.length > 99 ? "99+" : due.length}
      <span className="sr-only"> كلمات للمراجعة</span>
    </span>
  );
}

/** Main tabs in the header (wide screens). */
export function HeaderTabs() {
  return <HeaderTabsView pathname={usePathname() ?? "/"} />;
}

/** Bottom tab bar (phones), like a native app. */
export function BottomTabs() {
  return <BottomTabsView pathname={usePathname() ?? "/"} />;
}

/** The same bars before the current address is known (inside Suspense on dynamic pages). */
export function HeaderTabsFallback() {
  return <HeaderTabsView pathname="" />;
}
export function BottomTabsFallback() {
  return <BottomTabsView pathname="" />;
}

function HeaderTabsView({ pathname }: { pathname: string }) {
  return (
    <ul className="hidden items-center gap-1 md:flex">
      {TABS.map((t) => {
        const active = isActive(pathname, t.href);
        return (
          <li key={t.href}>
            <Link
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors ${active ? "bg-ink text-ground" : "hover:bg-surface-2"}`}
            >
              <span className="relative">
                <Icon name={t.icon} />
                {t.href === "/review" && <DueBadge />}
              </span>
              {t.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function BottomTabsView({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="التبويبات الرئيسية" className="print:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map((t) => {
          const active = isActive(pathname, t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${active ? "text-ink" : "text-muted"}`}
              >
                <span className={`relative grid h-8 w-14 place-items-center rounded-full transition-colors ${active ? "bg-accent-soft" : ""}`}>
                  <Icon name={t.icon} className="h-6 w-6" />
                  {t.href === "/review" && <DueBadge />}
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
