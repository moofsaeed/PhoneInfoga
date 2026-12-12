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

/** Completed lessons in one book; shows nothing until the learner has started one of them. */
export function BookStatus({ lessons }: { lessons: { id: string; wordCount: number }[] }) {
  const state = useProgressState();
  let started = 0;
  let done = 0;
  for (const l of lessons) {
    const stats = lessonStats(state.lessons[l.id] ?? EMPTY_LESSON, l.wordCount);
    if (stats.started) started++;
    if (stats.allStepsDone) done++;
  }
  if (!started) return null;
  return (
    <span className="text-sm text-muted">
      {done} من {lessons.length} مكتمل
    </span>
  );
}
