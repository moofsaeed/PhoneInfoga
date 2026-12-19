"use client";

import Link from "next/link";
import { useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { useLessonProgress } from "@/hooks/use-progress";
import { bookName, testHref } from "@/lib/book-test/links";
import type { Lesson, LessonSummary } from "@/lib/lesson-schema";
import { METHOD } from "@/lib/method";
import { STEP_IDS, lessonStats } from "@/lib/progress/store";
import { RateControl } from "./RateControl";
import { Stepper } from "./Stepper";
import { WordTracker } from "./WordTracker";
import { ChatStep } from "./steps/ChatStep";
import { ListenStep } from "./steps/ListenStep";
import { ReadStep } from "./steps/ReadStep";
import { ShadowStep } from "./steps/ShadowStep";
import { SpeakStep } from "./steps/SpeakStep";
import { WordsStep } from "./steps/WordsStep";

interface Props {
  lesson: Lesson;
  next: LessonSummary | null;
  chatOpening: string;
  /** Admin preview of an unpublished copy: the AI steps ask for that copy. */
  preview?: boolean;
}

export function LessonPlayer({ lesson, next, chatOpening, preview = false }: Props) {
  const p = useLessonProgress(lesson.id);
  const { progress } = p;
  const stats = lessonStats(progress, lesson.words.length);
  const lastOfBook = !next || next.level !== lesson.level || next.book !== lesson.book;
  const current = progress.currentStep;
  const step = METHOD[current];
  const stepDone = !!progress.steps[step.id];
  const topRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const goTo = (index: number) => {
    p.setCurrentStep(index);
    requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      topRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      headingRef.current?.focus({ preventScroll: true });
    });
  };

  const finishStep = () => {
    p.setStepDone(step.id, true);
    const nextUndone = STEP_IDS.findIndex((id, i) => i > current && !progress.steps[id]);
    if (nextUndone !== -1) goTo(nextUndone);
    else if (current < STEP_IDS.length - 1) goTo(current + 1);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-5">
        <div ref={topRef} className="scroll-mt-20 space-y-4">
          <Stepper current={current} done={progress.steps} onSelect={goTo} />
          <RateControl />
        </div>

        <section className="card p-4 sm:p-6" aria-labelledby="step-title">
          <p className="text-sm font-semibold text-muted">
            الخطوة {current + 1} من {METHOD.length}
          </p>
          <h2 id="step-title" ref={headingRef} tabIndex={-1} className="mb-4 text-2xl font-bold">
            {step.title}
          </h2>

          {step.id === "listen" && <ListenStep lesson={lesson} answers={progress.quizAnswers} onAnswer={p.setQuizAnswer} />}
          {step.id === "shadow" && <ShadowStep lesson={lesson} done={progress.shadowDone} onToggle={p.toggleShadow} />}
          {step.id === "read" && <ReadStep lesson={lesson} />}
          {step.id === "words" && <WordsStep lesson={lesson} />}
          {step.id === "speak" && <SpeakStep lesson={lesson} preview={preview} uses={progress.wordUses} onUses={p.addWordUses} />}
          {step.id === "chat" && (
            <ChatStep
              lesson={lesson}
              preview={preview}
              opening={chatOpening}
              saved={progress.chat}
              uses={progress.wordUses}
              onSave={p.setChat}
              onUses={p.addWordUses}
            />
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-5">
            {stepDone ? (
              <>
                <span className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-success-soft px-4 font-semibold text-success">
                  <Icon name="check" />
                  أنهيت هذه الخطوة
                </span>
                {current < METHOD.length - 1 && (
                  <button type="button" className="btn btn-secondary" onClick={() => goTo(current + 1)}>
                    الخطوة التالية
                    <Icon name="next" />
                  </button>
                )}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => p.setStepDone(step.id, false)}>
                  تراجع
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={finishStep}>
                <Icon name="check" />
                أنهيت هذه الخطوة
              </button>
            )}
          </div>
        </section>

        {stats.allStepsDone && (
          <section className="card border-2 border-success p-5" aria-labelledby="done-title">
            <h2 id="done-title" className="text-2xl font-bold">
              أحسنت! أنهيت الدرس 🎉
            </h2>
            <p className="mt-2 text-muted">
              {stats.squares < stats.totalSquares
                ? `ملأت ${stats.squares} من ${stats.totalSquares} مربعات. تحدّث أكثر مع شريك الدراسة لتملأ الباقي، فكل كلمة تحتاج أن تقولها.`
                : "استخدمت كل الكلمات الجديدة في كلامك. هذا هو الهدف بالضبط."}
            </p>
            {lastOfBook && (
              <p className="mt-3 rounded-2xl bg-accent-soft p-3">
                هذا آخر درس في {bookName(lesson.book)}. اختبر نفسك في كل ما تعلّمته فيه قبل أن تنتقل.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              {lastOfBook && !preview && (
                <Link href={testHref(lesson.level, lesson.book)} className="btn btn-primary">
                  <Icon name="trophy" />
                  اختبار نهاية الكتاب
                </Link>
              )}
              {next ? (
                <Link href={`/lesson/${next.id}`} className={lastOfBook && !preview ? "btn btn-secondary" : "btn btn-primary"}>
                  الدرس التالي: {next.titleAr}
                  <Icon name="next" />
                </Link>
              ) : (
                <Link href="/lessons" className={lastOfBook && !preview ? "btn btn-secondary" : "btn btn-primary"}>
                  عُد إلى قائمة الدروس
                  <Icon name="next" />
                </Link>
              )}
            </div>
          </section>
        )}
      </div>

      <aside className="lg:sticky lg:top-20 lg:self-start" aria-label="لوحة التقدّم">
        <WordTracker
          words={lesson.words}
          uses={progress.wordUses}
          stepsDone={stats.stepsDone}
          totalSteps={STEP_IDS.length}
          onTap={p.tapWordSquare}
          onRestart={() => {
            p.reset();
            goTo(0);
          }}
        />
      </aside>
    </div>
  );
}
