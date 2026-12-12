"use client";

import type { LessonWord } from "@/lib/lesson-schema";
import { SQUARES_PER_WORD } from "@/lib/progress/store";

interface Props {
  words: LessonWord[];
  uses: Record<string, number>;
  stepsDone: number;
  totalSteps: number;
  onTap: (word: string, index: number) => void;
  onRestart: () => void;
}

export function WordTracker({ words, uses, stepsDone, totalSteps, onTap, onRestart }: Props) {
  const filled = words.reduce((a, w) => a + Math.min(uses[w.word] ?? 0, SQUARES_PER_WORD), 0);
  const total = words.length * SQUARES_PER_WORD;
  const percent = Math.round((filled / total) * 100);

  return (
    <section className="card p-4" aria-labelledby="tracker-title">
      <h2 id="tracker-title" className="text-lg font-bold">
        تتبّع الكلمات
      </h2>
      <p className="mt-1 text-sm text-muted">
        كل مربّع = مرة استخدمت فيها الكلمة وأنت تتكلّم. تمتلئ تلقائيًا في خطوتَي التحدّث والمحادثة، ويمكنك لمسها يدويًا.
      </p>

      <div className="mt-4">
        <div className="flex items-baseline justify-between text-sm">
          <span id="tracker-progress-label" className="font-semibold">
            استخدام الكلمات
          </span>
          <span className="text-muted">
            {filled} / {total}
          </span>
        </div>
        <div
          role="progressbar"
          aria-labelledby="tracker-progress-label"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={`${filled} من ${total} مربعات`}
          className="mt-1 h-3 overflow-hidden rounded-full bg-surface-2 ring-1 ring-line"
        >
          <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted">
          الخطوات المنجزة: {stepsDone} من {totalSteps}
        </p>
      </div>

      <ul className="mt-4 space-y-3">
        {words.map((w) => {
          const n = Math.min(uses[w.word] ?? 0, SQUARES_PER_WORD);
          return (
            <li key={w.word}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="en font-semibold">{w.word}</span>
                <span className="truncate text-sm text-muted">{w.meaningAr}</span>
              </div>
              <div className="mt-1 flex gap-1.5" dir="ltr" role="group" aria-label={`مرات استخدام ${w.word}: ${n} من ${SQUARES_PER_WORD}`}>
                {Array.from({ length: SQUARES_PER_WORD }, (_, i) => {
                  const on = i < n;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onTap(w.word, i)}
                      aria-pressed={on}
                      aria-label={`${w.word}: المربع ${i + 1}`}
                      className={`h-11 w-11 rounded-lg border-2 transition-colors ${
                        on ? "border-success bg-success" : "border-line bg-surface hover:border-ink"
                      }`}
                    >
                      {on && <span className="text-lg font-bold text-surface" aria-hidden="true">✓</span>}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        className="btn btn-ghost btn-sm mt-4 w-full text-danger"
        onClick={() => {
          if (window.confirm("هل تريد إعادة الدرس من البداية؟ سيُمسح تقدّمك في هذا الدرس.")) onRestart();
        }}
      >
        إعادة الدرس من البداية
      </button>
    </section>
  );
}
