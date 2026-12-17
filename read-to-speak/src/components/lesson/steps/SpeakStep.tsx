"use client";

import { useRef, useState } from "react";
import { DictationField } from "@/components/ui/DictationField";
import { Icon } from "@/components/ui/Icon";
import { SpeakButton } from "@/components/ui/SpeakButton";
import type { CorrectionResult } from "@/lib/correction";
import type { Lesson } from "@/lib/lesson-schema";
import { countUses } from "@/lib/usage";
import { WordChips } from "../WordChips";

interface Props {
  lesson: Lesson;
  preview?: boolean;
  uses: Record<string, number>;
  onUses: (uses: Record<string, number>) => void;
}

export function SpeakStep({ lesson, preview = false, uses, onUses }: Props) {
  const [promptIndex, setPromptIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ data: CorrectionResult; used: string[] } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const submit = async () => {
    const text = answer.trim();
    if (text.length < 2 || loading || listening) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/correct", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lessonId: lesson.id, promptIndex, answer: text, ...(preview && { preview }) }),
      });
      const body = (await res.json().catch(() => null)) as (CorrectionResult & { error?: string }) | null;
      if (!res.ok || !body || body.error) {
        setError(body?.error ?? "تعذّر الحصول على التصحيح. حاول مرة أخرى.");
        return;
      }
      const found = countUses(text, lesson.words);
      onUses(found);
      setResult({ data: body, used: Object.keys(found) });
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch {
      setError("لا يوجد اتصال بالخادم. تحقّق من الإنترنت وحاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-muted">اختر سؤالًا وأجب عنه بصوتك (أو بالكتابة) في ثلاث إلى خمس جمل. حاول أن تستخدم أكبر عدد من الكلمات الجديدة.</p>

      <fieldset>
        <legend className="mb-2 font-semibold">اختر سؤالًا:</legend>
        <div className="grid gap-2">
          {lesson.prompts.map((p, i) => (
            <label
              key={i}
              className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border-2 p-3 ${
                promptIndex === i ? "border-ink bg-surface-2" : "border-line hover:border-ink"
              }`}
            >
              <input
                type="radio"
                name="speaking-prompt"
                checked={promptIndex === i}
                onChange={() => {
                  setPromptIndex(i);
                  setResult(null);
                }}
                className="mt-1.5 h-5 w-5 shrink-0 accent-[var(--ink)]"
              />
              <span className="en flex-1 text-lg">{p}</span>
            </label>
          ))}
        </div>
        <div className="mt-2">
          <SpeakButton text={lesson.prompts[promptIndex]} id={`prompt-${promptIndex}`} label="استمع إلى السؤال" compact variant="ghost" />
        </div>
      </fieldset>

      <WordChips words={lesson.words} uses={uses} />

      <DictationField
        label="إجابتك بالإنجليزية"
        value={answer}
        onChange={setAnswer}
        onListeningChange={setListening}
        onSubmitShortcut={submit}
        placeholder="I usually wake up at…"
        rows={5}
      />

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={submit} disabled={loading || listening || answer.trim().length < 2}>
          {loading ? "جارٍ التصحيح…" : "صحّح إجابتي"}
        </button>
        {listening && <span className="text-sm text-muted">أوقف التسجيل أولًا ثم اضغط «صحّح إجابتي».</span>}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2">
          {error}
        </p>
      )}

      {result && (
        <div ref={resultRef} tabIndex={-1} className="card space-y-4 p-4 sm:p-5" aria-labelledby="feedback-title">
          <div className="flex items-center justify-between gap-3">
            <h3 id="feedback-title" className="text-lg font-bold">
              التصحيح
            </h3>
            <span
              className={`en rounded-full px-3 py-1 font-display text-lg font-bold ${
                result.data.score >= 8 ? "bg-success-soft text-success" : result.data.score >= 5 ? "bg-surface-2" : "bg-danger-soft text-danger"
              }`}
              aria-label={`الدرجة ${result.data.score} من 10`}
            >
              {result.data.score}/10
            </span>
          </div>

          <div>
            <p className="text-sm font-semibold text-muted">النسخة المصحّحة</p>
            <p className="en mt-1 rounded-lg border-s-4 border-success bg-success-soft p-3 text-lg leading-8">{result.data.corrected}</p>
            <div className="mt-2">
              <SpeakButton text={result.data.corrected} id="corrected" label="استمع وكرّر" compact />
            </div>
          </div>

          {result.data.mistakes.length > 0 ? (
            <div>
              <p className="text-sm font-semibold text-muted">الأخطاء</p>
              <ul className="mt-2 space-y-2">
                {result.data.mistakes.map((m, i) => (
                  <li key={i} className="rounded-lg bg-surface-2 p-3">
                    <p className="en flex flex-wrap items-center gap-2 text-lg">
                      <del className="text-danger decoration-2">{m.wrong}</del>
                      <span aria-hidden="true">→</span>
                      <span className="sr-only">الصواب:</span>
                      <ins className="font-semibold text-success no-underline">{m.right}</ins>
                    </p>
                    {m.why && <p className="mt-1 text-sm">{m.why}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="font-semibold text-success">لا توجد أخطاء مهمّة. ممتاز!</p>
          )}

          {result.data.good && (
            <p>
              <span className="font-semibold">ما أحسنت فيه: </span>
              {result.data.good}
            </p>
          )}
          {result.data.tip && (
            <p className="rounded-lg border border-accent bg-accent-soft p-3">
              <span className="font-semibold">نصيحة: </span>
              {result.data.tip}
            </p>
          )}

          <p className="text-sm">
            {result.used.length > 0 ? (
              <>
                كلمات الدرس التي استخدمتها: <span className="en font-semibold">{result.used.join(", ")}</span> (أُضيفت إلى جدول التتبّع)
              </>
            ) : (
              "لم تستخدم أي كلمة من كلمات الدرس هذه المرة. جرّب مرة أخرى وأدخل كلمة أو اثنتين."
            )}
          </p>

          {result.data.followup && (
            <div className="rounded-lg bg-surface-2 p-3">
              <p className="text-sm font-semibold text-muted">سؤال للمتابعة</p>
              <p className="en mt-1 text-lg">{result.data.followup}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <SpeakButton text={result.data.followup} id="followup" label="استمع" compact />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setAnswer("");
                    setResult(null);
                  }}
                >
                  <Icon name="refresh" />
                  إجابة جديدة
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
