"use client";

import { useDailyGoal } from "@/hooks/use-progress";
import { DAILY_GOALS } from "@/lib/progress/practice";

const GOALS: Record<number, { name: string; note: string }> = {
  20: { name: "خفيف", note: "نحو 10 دقائق" },
  40: { name: "منتظم", note: "نحو 20 دقيقة" },
  80: { name: "مكثّف", note: "نحو 40 دقيقة" },
};

/** Daily goal in points; kept on this device, used by the dashboard and the streak. */
export function DailyGoalPicker() {
  const [goal, setGoal] = useDailyGoal();
  return (
    <div role="radiogroup" aria-label="الهدف اليومي" className="grid gap-2 sm:grid-cols-3">
      {DAILY_GOALS.map((g) => (
        <button
          key={g}
          type="button"
          role="radio"
          aria-checked={goal === g}
          onClick={() => setGoal(g)}
          className="flex min-h-11 flex-col items-start rounded-xl border border-line bg-surface px-4 py-3 text-start hover:border-line-strong aria-checked:border-accent aria-checked:bg-accent-soft"
        >
          <span className="font-bold">{GOALS[g].name}</span>
          <span className="text-sm text-muted">
            <span className="en">{g}</span> نقطة · {GOALS[g].note}
          </span>
        </button>
      ))}
    </div>
  );
}
