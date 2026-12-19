"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useBookTests } from "@/hooks/use-book-tests";
import { usePlacement } from "@/hooks/use-placement";
import { useHydrated, usePracticeStats, useProgressState } from "@/hooks/use-progress";
import { testHref } from "@/lib/book-test/links";
import { LEVEL_NAMES } from "@/lib/level-names";
import { pickContinue, readyBookTests, recommendations, type LessonRef } from "@/lib/progress/next-steps";
import { STEP_IDS } from "@/lib/progress/steps";

const KIND_LABEL = { resume: "تابع من حيث توقفت", next: "درسك التالي", start: "ابدأ رحلتك" } as const;

/** The most important element of the dashboard: the one lesson to open now. */
export function ContinueCard({ lessons }: { lessons: LessonRef[] }) {
  const hydrated = useHydrated();
  const state = useProgressState();
  const placement = usePlacement();
  if (!hydrated) return <div className="card h-48 animate-pulse bg-surface-2" aria-hidden="true" />;
  const pick = pickContinue(state, lessons, placement?.level);
  if (!pick) {
    return (
      <section className="card hero-card p-6">
        <p className="text-sm font-semibold text-accent-strong">أنهيت كل الدروس</p>
        <h2 className="mt-1 text-2xl font-bold">ثمانية مستويات كاملة. إنجاز كبير!</h2>
        <p className="mt-2 text-muted">راجع كلماتك واختبر نفسك في الكتب لتحافظ على ما تعلّمته.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/review" className="btn btn-primary">المراجعة</Link>
          <Link href="/tests" className="btn btn-secondary">اختباراتي</Link>
        </div>
      </section>
    );
  }
  const { lesson, kind, stepsDone, minutesLeft } = pick;
  return (
    <section aria-labelledby="continue-title" className="card hero-card overflow-hidden p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-accent-strong">{KIND_LABEL[kind]}</p>
          <h2 id="continue-title" className="mt-1 text-2xl font-bold sm:text-3xl">
            {lesson.titleAr}
          </h2>
          <p className="mt-1 truncate text-muted">
            <span className="en">{lesson.title}</span>
          </p>
          <p className="mt-3 flex flex-wrap gap-2 text-sm">
            <span className="badge badge-accent">
              <span className="en">{lesson.level}</span> · {LEVEL_NAMES[lesson.level]}
            </span>
            <span className="badge">{lesson.book === 1 ? "الكتاب الأول" : "الكتاب الثاني"} · الدرس {lesson.order}</span>
            <span className="badge">
              <Icon name="clock" className="h-3.5 w-3.5" />
              نحو {minutesLeft} دقيقة
            </span>
          </p>
        </div>
        <Link href={`/lesson/${lesson.id}`} className="btn btn-primary btn-lg w-full sm:w-auto">
          {kind === "resume" ? "تابع الدرس" : "ابدأ الدرس"}
          <Icon name="next" />
        </Link>
      </div>
      <div className="mt-5">
        <div className="flex items-center justify-between text-sm text-muted">
          <span>خطوات الدرس</span>
          <span>
            <span className="en">{stepsDone}</span> من <span className="en">{STEP_IDS.length}</span>
          </span>
        </div>
        <ol className="mt-2 grid grid-cols-6 gap-1.5" aria-hidden="true">
          {STEP_IDS.map((s, i) => (
            <li key={s} className={`h-2 rounded-full ${state.lessons[lesson.id]?.steps[s] ? "bg-success" : i === stepsDone ? "bg-accent" : "bg-surface-2"}`} />
          ))}
        </ol>
      </div>
      {kind === "start" && !placement && (
        <p className="mt-4 text-sm text-muted">
          لست متأكدًا من مستواك؟{" "}
          <Link href="/placement" className="font-semibold text-accent-strong underline-offset-4 hover:underline">
            اختبار تحديد المستوى
          </Link>{" "}
          اختياري.
        </p>
      )}
    </section>
  );
}

/** Rule-based suggestions from the learner's own data: due reviews, a book test that is ready, the placement test. */
export function NextActions({ lessons }: { lessons: LessonRef[] }) {
  const hydrated = useHydrated();
  const stats = usePracticeStats();
  const state = useProgressState();
  const tests = useBookTests();
  const placement = usePlacement();
  if (!hydrated) return null;
  const recs = recommendations({ stats, ready: readyBookTests(state, lessons, tests), hasPlacement: !!placement, testHref });
  if (!recs.length) return null;
  return (
    <section aria-labelledby="next-title" className="space-y-3">
      <h2 id="next-title" className="text-xl font-bold">
        مقترح لك الآن
      </h2>
      <ul className="grid gap-3 md:grid-cols-3">
        {recs.map((r) => (
          <li key={r.id}>
            <Link href={r.href} className="card flex h-full items-start gap-3 p-4 hover:border-line-strong">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong">
                <Icon name={r.icon} />
              </span>
              <span>
                <span className="block font-bold">{r.title}</span>
                <span className="block text-sm text-muted">{r.reason}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A one-line greeting that depends on what the learner has done today. */
export function Greeting() {
  const hydrated = useHydrated();
  const s = usePracticeStats();
  const text = !hydrated ? "\u00a0" : !s.xp ? "أهلًا بك. أول درس يأخذ نصف ساعة تقريبًا." : s.todayXp ? `${s.todayXp} نقطة اليوم. استمر!` : s.streak ? `سلسلتك ${s.streak} ${s.streak === 1 ? "يوم" : "أيام"}. درس اليوم يحافظ عليها.` : "مرحبًا بعودتك.";
  return <p className="mt-1 text-lg text-muted">{text}</p>;
}
