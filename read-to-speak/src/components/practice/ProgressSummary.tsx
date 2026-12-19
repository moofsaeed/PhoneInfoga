"use client";

import { useHydrated, usePracticeStats } from "@/hooks/use-progress";

/** The learner's totals as big numbers. */
export function ProgressSummary() {
  const hydrated = useHydrated();
  const s = usePracticeStats();
  const items = [
    { label: "نقاط", value: s.xp, en: "XP" },
    { label: "دروس مكتملة", value: s.lessonsDone },
    { label: "كلمات قلتها", value: s.wordsUsed },
    { label: "كلمات راسخة", value: s.wordsMastered },
    { label: "مراجعات", value: s.reviewsDone },
    { label: "أيام تدرّب", value: s.activeDays },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((it) => (
        <div key={it.label} className="card p-4">
          <dt className="text-sm text-muted">{it.label}</dt>
          <dd className="en mt-1 font-display text-3xl font-bold">{hydrated ? it.value : "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
