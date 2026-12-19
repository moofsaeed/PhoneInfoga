"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useDailyGoal, useHydrated, usePracticeStats, useProgressState } from "@/hooks/use-progress";
import { DAILY_GOALS, badges } from "@/lib/progress/practice";
import { STEP_IDS } from "@/lib/progress/store";
import { ProgressRing } from "./ProgressRing";

export type LessonRef = { id: string; titleAr: string; title: string; level: string };

const GOAL_NAMES: Record<number, string> = { 20: "خفيف", 40: "منتظم", 80: "مكثّف" };

/** "Today" panel: streak, daily goal, level, words due for review and the lesson to continue. */
export function PracticeDashboard({ lessons }: { lessons: LessonRef[] }) {
  const hydrated = useHydrated();
  const stats = usePracticeStats();
  const state = useProgressState();
  const [goal, setGoal] = useDailyGoal();
  if (!hydrated) return <DashboardSkeleton />;

  const goalDone = stats.todayXp >= goal;
  const levelSpan = stats.level.to - stats.level.from;
  const levelIn = stats.xp - stats.level.from;
  const earned = badges(stats).filter((b) => b.earned).length;

  // The most recently touched lesson that is not finished, else the first lesson not started.
  const byRecent = Object.entries(state.lessons)
    .filter(([, p]) => !STEP_IDS.every((s) => p.steps[s]))
    .sort(([, a], [, b]) => b.updatedAt - a.updatedAt);
  const lessonIds = new Set(lessons.map((l) => l.id));
  const continueId = byRecent.find(([id]) => lessonIds.has(id))?.[0] ?? lessons.find((l) => !state.lessons[l.id])?.id;
  const continueLesson = lessons.find((l) => l.id === continueId);
  const maxWeek = Math.max(goal, ...stats.week.map((d) => d.xp));

  return (
    <section aria-labelledby="today-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="today-title" className="text-2xl font-bold sm:text-3xl">
          تدريب اليوم
        </h2>
        <p className="text-sm text-muted">{goalDone ? "أنجزت هدف اليوم. أحسنت!" : "خطوة صغيرة كل يوم تبني العادة."}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card glow flex items-center gap-4 p-4">
          <ProgressRing value={stats.todayXp} max={goal} label={`هدف اليوم: ${stats.todayXp} من ${goal} نقطة`}>
            <span>
              <span className="en block font-display text-xl font-bold">{stats.todayXp}</span>
              <span className="en block text-xs text-muted">/ {goal}</span>
            </span>
          </ProgressRing>
          <div className="min-w-0">
            <p className="font-bold">هدف اليوم</p>
            <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label="اختر هدفك اليومي">
              {DAILY_GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  aria-pressed={goal === g}
                  className="chip min-h-11 aria-pressed:border-accent aria-pressed:bg-accent-soft"
                >
                  {GOAL_NAMES[g]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="card flex items-center gap-4 p-4">
          <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl ${stats.streak ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted"}`}>
            <Icon name="flame" className="h-9 w-9" />
          </span>
          <div>
            <p className="font-bold">
              <span className="en font-display text-2xl">{stats.streak}</span> {stats.streak === 1 ? "يوم" : "أيام"} متتالية
            </p>
            <p className="text-sm text-muted">
              {stats.frozeOn ? "يوم واحد فاتك هذا الأسبوع وسامحناك فيه." : `أطول سلسلة: ${stats.bestStreak} ${stats.bestStreak === 1 ? "يوم" : "أيام"}`}
            </p>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-bold">
              المستوى <span className="en font-display text-2xl">{stats.level.level}</span>
            </p>
            <p className="en text-sm text-muted">{stats.xp} XP</p>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label="التقدّم نحو المستوى التالي" aria-valuemin={0} aria-valuemax={levelSpan} aria-valuenow={levelIn}>
            <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${(levelIn / levelSpan) * 100}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">
            باقي {stats.level.to - stats.xp} نقطة للمستوى التالي · {earned} {earned === 1 ? "وسام" : "أوسمة"}
          </p>
        </div>

        <Link href="/review" className="card group flex items-center gap-4 p-4 hover:border-ink">
          <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl ${stats.due.length ? "bg-ink text-ground" : "bg-surface-2 text-muted"}`}>
            <Icon name="cards" className="h-8 w-8" />
          </span>
          <span>
            <span className="block font-bold">مراجعة الكلمات</span>
            <span className="block text-sm text-muted">
              {stats.due.length
                ? `${stats.due.length} ${stats.due.length === 1 ? "كلمة تنتظرك" : "كلمات تنتظرك"} اليوم`
                : stats.wordsUsed
                  ? "لا شيء اليوم. عُد غدًا."
                  : "تبدأ بعد أول كلمة تقولها في درس."}
            </span>
          </span>
        </Link>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        {continueLesson && (
          <Link href={`/lesson/${continueLesson.id}`} className="card hero-card group flex items-center justify-between gap-4 p-5 lg:col-span-2">
            <span className="min-w-0">
              <span className="block text-sm font-medium text-muted">{state.lessons[continueLesson.id] ? "تابع من حيث توقفت" : "الدرس التالي"}</span>
              <span className="mt-1 block truncate text-xl font-bold">{continueLesson.titleAr}</span>
              <span className="en block truncate text-muted">
                {continueLesson.level} · {continueLesson.title}
              </span>
            </span>
            <span className="btn btn-primary shrink-0">
              ابدأ
              <Icon name="next" />
            </span>
          </Link>
        )}
        <div className="card p-4">
          <p className="font-bold">نقاطك في آخر ٧ أيام</p>
          <ol className="mt-3 flex h-20 items-end gap-1.5" aria-label="النقاط اليومية لآخر سبعة أيام">
            {stats.week.map((d, i) => (
              <li key={d.day} className="flex flex-1 flex-col items-center gap-1">
                <span className="sr-only">
                  {i === 6 ? "اليوم" : `قبل ${6 - i} ${6 - i === 1 ? "يوم" : "أيام"}`}: {d.xp} نقطة
                </span>
                <span
                  aria-hidden="true"
                  className={`w-full rounded-md ${d.xp >= goal ? "bg-success" : d.xp ? "bg-accent" : "bg-surface-2"}`}
                  style={{ height: `${Math.max(8, (d.xp / maxWeek) * 72)}px` }}
                />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="card h-28 animate-pulse bg-surface-2" />
      ))}
    </div>
  );
}
