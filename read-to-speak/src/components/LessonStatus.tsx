"use client";

import { useProgressState } from "@/hooks/use-progress";
import { EMPTY_LESSON, STEP_IDS, lessonStats } from "@/lib/progress/store";

export function LessonStatus({ lessonId, wordCount }: { lessonId: string; wordCount: number }) {
  const state = useProgressState();
  const stats = lessonStats(state.lessons[lessonId] ?? EMPTY_LESSON, wordCount);
  if (!stats.started) return <span className="text-sm text-muted">لم تبدأ بعد</span>;
  if (stats.allStepsDone) {
    return (
      <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-sm font-semibold text-success">
        ✓ مكتمل
      </span>
    );
  }
  return (
    <span className="text-sm font-medium text-ink">
      {stats.stepsDone} من {STEP_IDS.length} خطوات
    </span>
  );
}
