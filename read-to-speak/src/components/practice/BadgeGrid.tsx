"use client";

import { Icon } from "@/components/ui/Icon";
import { useHydrated, usePracticeStats } from "@/hooks/use-progress";
import { badges } from "@/lib/progress/practice";

export function BadgeGrid() {
  const hydrated = useHydrated();
  const stats = usePracticeStats();
  const list = badges(stats);
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {list.map((b) => (
        <li key={b.id} className={`card p-4 ${b.earned ? "glow" : ""}`}>
          <span className={`grid h-12 w-12 place-items-center rounded-xl ${b.earned ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted"}`}>
            <Icon name="trophy" className="h-7 w-7" />
          </span>
          <p className="mt-2 font-bold">
            {b.title}
            {b.earned && <span className="sr-only"> (حصلت عليه)</span>}
          </p>
          <p className="text-sm text-muted">{b.description}</p>
          {!b.earned && hydrated && (
            <div className="mt-2">
              <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                <div className="h-full rounded-full bg-accent" style={{ width: `${(b.progress / b.goal) * 100}%` }} />
              </div>
              <p className="en mt-1 text-xs text-muted">
                {b.progress} / {b.goal}
              </p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
