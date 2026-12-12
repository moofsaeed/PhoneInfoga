"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useTTS } from "@/hooks/use-tts";
import type { Lesson } from "@/lib/lesson-schema";

interface Props {
  lesson: Lesson;
  answers: Record<string, string>;
  onAnswer: (index: number, answer: string) => void;
}

export function ListenStep({ lesson, answers, onAnswer }: Props) {
  const tts = useTTS();
  const [showText, setShowText] = useState(false);
  const correct = lesson.quiz.filter((q, i) => answers[String(i)] === q.answer).length;
  const answered = lesson.quiz.filter((_, i) => answers[String(i)] !== undefined).length;

  return (
    <div className="space-y-6">
      <p className="text-muted">استمع إلى النص كاملًا دون أن تقرأه. ابدأ بالسرعة البطيئة، ثم أعد الاستماع بالسرعة العادية.</p>

      {tts.supported ? (
        <div className="flex flex-wrap gap-3">
          {(
            [
              { id: "passage-slow", label: "استمع ببطء", factor: 0.8 },
              { id: "passage-normal", label: "استمع بالسرعة العادية", factor: 1 },
            ] as const
          ).map((b) => {
            const playing = tts.speakingId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                className={`btn ${b.factor === 1 ? "btn-primary" : "btn-secondary"}`}
                aria-pressed={playing}
                onClick={() => (playing ? tts.stop() : tts.speak(lesson.text, { id: b.id, rateFactor: b.factor }))}
              >
                <Icon name={playing ? "stop" : "play"} />
                {playing ? "إيقاف" : b.label}
              </button>
            );
          })}
        </div>
      ) : (
        <p role="note" className="rounded-lg bg-danger-soft px-3 py-2 text-sm">
          متصفحك لا يدعم القراءة الصوتية. افتح النص واقرأه بصوت عالٍ بدلًا من الاستماع.
        </p>
      )}

      <div>
        <button type="button" className="btn btn-ghost" aria-expanded={showText} aria-controls="listen-text" onClick={() => setShowText((v) => !v)}>
          <Icon name={showText ? "eyeOff" : "eye"} />
          {showText ? "أخفِ النص" : "أظهر النص"}
        </button>
        <div id="listen-text" hidden={!showText} className="en mt-3 space-y-3 rounded-xl bg-surface-2 p-4 text-lg leading-8">
          {lesson.text.split(/\n\s*\n/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>

      <section aria-labelledby="quiz-title" className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 id="quiz-title" className="text-lg font-bold">
            أسئلة الفهم
          </h3>
          {answered > 0 && (
            <span className="text-sm text-muted" aria-live="polite">
              {correct} صحيحة من {lesson.quiz.length}
            </span>
          )}
        </div>
        <ol className="space-y-4">
          {lesson.quiz.map((q, qi) => {
            const chosen = answers[String(qi)];
            const isRight = chosen === q.answer;
            return (
              <li key={qi} className="rounded-xl border border-line p-4">
                <fieldset>
                  <legend className="en mb-3 font-semibold">
                    {qi + 1}. {q.question}
                  </legend>
                  <div className="grid gap-2">
                    {q.options.map((opt) => {
                      const selected = chosen === opt;
                      const state = !chosen ? "" : opt === q.answer ? "right" : selected ? "wrong" : "";
                      return (
                        <label
                          key={opt}
                          className={`en flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border-2 px-3 py-2 ${
                            state === "right"
                              ? "border-success bg-success-soft"
                              : state === "wrong"
                                ? "border-danger bg-danger-soft"
                                : "border-line hover:border-ink"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${qi}`}
                            value={opt}
                            checked={selected}
                            onChange={() => onAnswer(qi, opt)}
                            className="h-5 w-5 accent-[var(--ink)]"
                          />
                          <span className="flex-1">{opt}</span>
                          {state === "right" && <Icon name="check" className="h-5 w-5 text-success" />}
                          {state === "wrong" && <Icon name="x" className="h-5 w-5 text-danger" />}
                        </label>
                      );
                    })}
                  </div>
                  {chosen && (
                    <p aria-live="polite" className={`mt-2 text-sm font-semibold ${isRight ? "text-success" : "text-danger"}`}>
                      {isRight ? "إجابة صحيحة! أحسنت." : "ليست الإجابة الصحيحة. الإجابة الصحيحة مظلّلة بالأخضر، استمع مرة أخرى."}
                    </p>
                  )}
                </fieldset>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
