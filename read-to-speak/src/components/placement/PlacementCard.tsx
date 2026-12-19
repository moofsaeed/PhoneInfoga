"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { usePlacement } from "@/hooks/use-placement";
import { useHydrated } from "@/hooks/use-progress";
import { LEVEL_NAMES } from "@/lib/level-names";
import { LEVEL_CAN_DO } from "@/lib/placement/levels";

/** The saved placement result on "my tests", or an invitation to take the optional test. */
export function PlacementCard() {
  const hydrated = useHydrated();
  const saved = usePlacement();
  if (!hydrated) return <div className="card h-32 animate-pulse bg-surface-2" aria-hidden="true" />;
  if (!saved) {
    return (
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong">
            <Icon name="target" />
          </span>
          <div>
            <p className="font-bold">لم تجرّب اختبار تحديد المستوى بعد</p>
            <p className="text-sm text-muted">اختياري، ونحو عشر دقائق، ويقترح عليك المستوى الذي تبدأ منه.</p>
          </div>
        </div>
        <Link href="/placement" className="btn btn-primary">
          ابدأ الاختبار
        </Link>
      </div>
    );
  }
  const date = new Date(saved.at);
  return (
    <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent text-accent-ink">
          <span className="en font-display text-lg font-bold">{saved.level}</span>
        </span>
        <div>
          <p className="font-bold">
            مستواك المقترح: {LEVEL_NAMES[saved.level]}
          </p>
          <p className="text-sm text-muted">{LEVEL_CAN_DO[saved.level]}</p>
          {!Number.isNaN(date.getTime()) && (
            <p className="mt-1 text-xs text-muted">
              تاريخ الاختبار: <span className="en">{date.toISOString().slice(0, 10)}</span>
            </p>
          )}
        </div>
      </div>
      <Link href="/placement" className="btn btn-secondary">
        أعد الاختبار
      </Link>
    </div>
  );
}
