"use client";

import Link from "next/link";
import { useState } from "react";
import { ProgressRing } from "@/components/practice/ProgressRing";
import { Icon } from "@/components/ui/Icon";
import { saveBookTestAttempt, useBookTests } from "@/hooks/use-book-tests";
import { useHydrated, useProgressState } from "@/hooks/use-progress";
import { useTTS } from "@/hooks/use-tts";
import {
  KINDS,
  KIND_COUNTS,
  KIND_LABELS,
  PASS_PERCENT,
  bookKey,
  buildBookTest,
  isCorrect,
  scoreTest,
  withoutAudio,
  type TestItem,
  type TestLesson,
  type TestScore,
} from "@/lib/book-test/build";
import { bookName, testHref } from "@/lib/book-test/links";
import { LEVELS, type Level } from "@/lib/lesson-schema";
import { LEVEL_NAMES } from "@/lib/level-names";
import { EMPTY_LESSON, lessonStats } from "@/lib/progress/store";

type Phase = { name: "intro" } | { name: "test" } | { name: "result"; score: TestScore };

interface Props {
  level: Level;
  book: 1 | 2;
  lessons: TestLesson[];
  /** Where to go after passing: the first lesson of the next book. */
  next: { id: string; label: string } | null;
}

/** An end-of-book test: intro, 20 questions without feedback, then the score and a review. */
export function BookTest({ level, book, lessons, next }: Props) {
  const hydrated = useHydrated();
  const progress = useProgressState();
  const records = useBookTests();
  const tts = useTTS();
  const key = bookKey(level, book);
  const record = records[key];

  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const [items, setItems] = useState<TestItem[]>([]);
  const [answers, setAnswers] = useState<(string | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [plays, setPlays] = useState(0);
  const [audioOff, setAudioOff] = useState(false);

  const done = lessons.filter((l) => lessonStats(progress.lessons[l.id] ?? EMPTY_LESSON, l.words.length).allStepsDone).length;
  const titleOf = (id: string) => lessons.find((l) => l.id === id);

  function begin() {
    setItems(buildBookTest(lessons, { canListen: tts.supported && !audioOff }));
    setAnswers([]);
    setIndex(0);
    setChoice(null);
    setTyped("");
    setPlays(0);
    setPhase({ name: "test" });
    window.scrollTo({ top: 0 });
  }

  function submit(answer: string | null) {
    tts.stop();
    const all = [...answers, answer];
    setAnswers(all);
    setChoice(null);
    setTyped("");
    setPlays(0);
    if (index + 1 < items.length) {
      setIndex(index + 1);
      return;
    }
    const score = scoreTest(items, all);
    saveBookTestAttempt(key, score.percent);
    setPhase({ name: "result", score });
    window.scrollTo({ top: 0 });
  }

  function noAudio() {
    tts.stop();
    setAudioOff(true);
    setItems(withoutAudio(items, index));
    setPlays(0);
    setChoice(null);
  }

  if (!hydrated) return <div className="card h-72 animate-pulse bg-surface-2" aria-hidden="true" />;

  /* ---------------- intro ---------------- */
  if (phase.name === "intro") {
    const total = Object.values(KIND_COUNTS).reduce((a, b) => a + b, 0);
    return (
      <div className="space-y-6">
        <section className="hero-card p-6 sm:p-8" aria-labelledby="intro-title">
          <h2 id="intro-title" className="text-2xl font-bold">
            {record ? "تريد أن تحسّن نتيجتك؟" : "هل تتذكّر ما تعلّمته في هذا الكتاب؟"}
          </h2>
          <p className="mt-2 text-muted">
            {total} سؤالًا من دروس {bookName(book)} العشرة، في نحو عشر دقائق. تنجح بـ <span className="en">{PASS_PERCENT}%</span> فأكثر، وتظهر الإجابات
            الصحيحة في النهاية.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {KINDS.map((k) => (
              <li key={k} className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2">
                <Icon name="check" className="h-5 w-5 shrink-0 text-success" />
                <span className="font-semibold">{KIND_LABELS[k].title}</span>
                <span className="ms-auto text-sm text-muted">{countLabel(KIND_COUNTS[k])}</span>
              </li>
            ))}
          </ul>
          <p className={`mt-4 rounded-2xl p-3 text-sm ${done === lessons.length ? "bg-success-soft" : "bg-surface-2"}`}>
            {done === lessons.length
              ? `أنهيت كل دروس الكتاب (${lessons.length}). أنت جاهز.`
              : `أنهيت ${done} من ${lessons.length} دروس. الأفضل أن تنهي دروس الكتاب أولًا، لكن يمكنك أن تختبر نفسك الآن.`}
          </p>
          {record && (
            <p className="mt-3 text-sm text-muted">
              أفضل نتيجة لك: <span className="en font-semibold text-ink">{record.best}%</span> · المحاولات: <span className="en">{record.attempts}</span>
              {record.passedAt && " · ناجح ✓"}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary text-lg" onClick={begin}>
              ابدأ الاختبار
              <Icon name="next" />
            </button>
            <Link href={`/lessons#level-${level}`} className="btn btn-secondary text-lg">
              راجع الدروس أولًا
            </Link>
          </div>
          {!tts.supported && <p className="mt-3 text-sm text-muted">متصفّحك لا يدعم الصوت، فستكون أسئلة الاستماع مكتوبة.</p>}
        </section>
      </div>
    );
  }

  /* ---------------- result ---------------- */
  if (phase.name === "result") {
    return <Result score={phase.score} items={items} answers={answers} level={level} book={book} next={next} titleOf={titleOf} onRetry={begin} />;
  }

  /* ---------------- a question ---------------- */
  const item = items[index];
  if (!item) return null;
  const listening = item.kind === "listen";
  const recall = item.kind === "recall";
  const firstOfKind = index === 0 || items[index - 1].kind !== item.kind;
  const audioId = `booktest-${item.id}`;
  const slow = level === "Pre-A1" || level === "A1";
  const answer = recall ? (typed.trim() ? typed : null) : choice;

  return (
    <section className="card overflow-hidden" aria-labelledby="q-title">
      <div className="border-b border-line bg-surface-2 px-5 py-3">
        <div className="flex items-center justify-between gap-2 text-sm font-semibold">
          <span>
            السؤال {index + 1} من {items.length}
          </span>
          <span className="chip">{KIND_LABELS[item.kind].title}</span>
        </div>
        <div className="mt-2 flex gap-0.5" aria-hidden="true">
          {items.map((b, i) => (
            <span key={b.id} className={`h-1.5 flex-1 rounded-full ${i < index ? "bg-ink" : i === index ? "bg-accent" : "bg-line"}`} />
          ))}
        </div>
      </div>

      <div className="space-y-4 p-5">
        <p className={firstOfKind ? "font-semibold" : "text-muted"}>{KIND_LABELS[item.kind].instruction}</p>

        {listening && item.audio ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setPlays((n) => n + 1);
                tts.speak(item.audio!, { id: audioId, rateFactor: slow ? 0.85 : 0.95 });
              }}
            >
              <Icon name={tts.speakingId === audioId ? "volume" : "play"} />
              {plays === 0 ? "استمع إلى الجملة" : "استمع مرة أخرى"}
            </button>
            <button type="button" className="min-h-11 text-sm text-muted underline underline-offset-4" onClick={noAudio}>
              لا أسمع الصوت؟ استبدله بسؤال مكتوب
            </button>
          </div>
        ) : (
          <h2 id="q-title" className={`text-xl font-semibold sm:text-2xl ${recall ? "" : "en"}`} dir={recall ? undefined : "ltr"}>
            {item.prompt}
          </h2>
        )}
        {listening && (
          <h2 id="q-title" className="sr-only">
            سؤال استماع
          </h2>
        )}

        {recall ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (answer) submit(answer);
            }}
          >
            <label htmlFor="recall-input" className="sr-only">
              اكتب الكلمة بالإنجليزية
            </label>
            <input
              id="recall-input"
              dir="ltr"
              lang="en"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={60}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="type the word"
              className="en min-h-12 w-full rounded-2xl border border-line bg-surface px-4 text-lg focus:border-accent"
            />
          </form>
        ) : (
          <fieldset>
            <legend className="sr-only">اختر إجابة</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {item.options!.map((opt) => {
                const selected = choice === opt;
                const arabic = /[\u0600-\u06FF]/.test(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={selected}
                    disabled={listening && plays === 0}
                    onClick={() => setChoice(opt)}
                    className={`flex min-h-12 items-center rounded-2xl border px-4 py-2 text-start text-lg transition-colors disabled:opacity-50 ${arabic ? "" : "en"} ${
                      selected ? "border-accent bg-accent-soft font-semibold" : "border-line bg-surface hover:border-ink/40"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {listening && plays === 0 && <p className="mt-2 text-sm text-muted">استمع أولًا، ثم اختر الكلمة.</p>}
          </fieldset>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button type="button" className="btn btn-ghost" onClick={() => submit(null)}>
            لا أعرف
          </button>
          <button type="button" className="btn btn-primary" disabled={answer === null} onClick={() => submit(answer)}>
            {index + 1 < items.length ? "التالي" : "أنهِ الاختبار"}
            <Icon name="next" />
          </button>
        </div>
      </div>
    </section>
  );
}

function Result({
  score,
  items,
  answers,
  level,
  book,
  next,
  titleOf,
  onRetry,
}: {
  score: TestScore;
  items: TestItem[];
  answers: (string | null)[];
  level: Level;
  book: 1 | 2;
  next: Props["next"];
  titleOf: (id: string) => TestLesson | undefined;
  onRetry: () => void;
}) {
  const mistakes = items.map((it, i) => ({ it, given: answers[i] ?? null })).filter(({ it, given }) => !isCorrect(it, given));
  return (
    <div className="space-y-6">
      <section className={`card overflow-hidden ${score.passed ? "glow" : ""}`} aria-labelledby="result-title">
        <div className="hero-band flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center sm:gap-6 sm:p-8">
          <ProgressRing value={score.percent} max={100} size={128} stroke={12} label={`النتيجة ${score.percent}%`}>
            <span className="en font-display text-3xl font-bold">{score.percent}%</span>
          </ProgressRing>
          <div className="min-w-0 sm:flex-1">
            <h2 id="result-title" className="text-2xl font-bold sm:text-3xl">
              {score.passed ? "نجحت في الكتاب! 🎉" : "لم تصل إلى درجة النجاح بعد"}
            </h2>
            <p className="mt-2 text-lg">
              إجاباتك الصحيحة: <span className="en font-semibold">{score.correct}</span> من <span className="en">{score.total}</span>.
              {score.passed ? null : (
                <>
                  {" "}
                  النجاح من <span className="en">{PASS_PERCENT}%</span>.
                </>
              )}
            </p>
            <p className="mt-1 text-muted">
              {score.passed
                ? "أنت تتذكّر كلمات هذا الكتاب وتفهم نصوصه. استمر إلى الكتاب التالي، وراجع الكلمات التي أخطأت فيها."
                : "هذا طبيعي: الاختبار يُظهر ما تحتاج مراجعته. أعد الدروس المقترحة أدناه، ثم اختبر نفسك مرة أخرى."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {score.passed && next ? (
                <Link href={`/lesson/${next.id}`} className="btn btn-primary">
                  {next.label}
                  <Icon name="next" />
                </Link>
              ) : null}
              <button type="button" className={score.passed ? "btn btn-secondary" : "btn btn-primary"} onClick={onRetry}>
                <Icon name="refresh" />
                اختبار جديد
              </button>
              <Link href="/review" className="btn btn-ghost">
                راجع كلماتك
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-6 p-5 sm:grid-cols-2">
          <div>
            <h3 className="font-bold">نتيجتك في كل قسم</h3>
            <ul className="mt-3 space-y-2">
              {KINDS.filter((k) => score.byKind[k]).map((k) => {
                const s = score.byKind[k]!;
                const ratio = s.correct / Math.max(1, s.total);
                return (
                  <li key={k} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3">
                    <span className="text-sm font-semibold">{KIND_LABELS[k].title}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
                      <span className={`block h-full rounded-full ${ratio >= PASS_PERCENT / 100 ? "bg-success" : "bg-accent"}`} style={{ width: `${ratio * 100}%` }} />
                    </span>
                    <span className="en text-sm text-muted">
                      {s.correct}/{s.total}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <h3 className="font-bold">{score.weakLessons.length ? "دروس تستحق المراجعة" : "لا أخطاء!"}</h3>
            {score.weakLessons.length ? (
              <ul className="mt-3 space-y-2">
                {score.weakLessons.slice(0, 4).map(({ lessonId, wrong }) => {
                  const l = titleOf(lessonId);
                  return (
                    <li key={lessonId}>
                      <Link href={`/lesson/${lessonId}`} className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 hover:border-ink">
                        <span className="font-semibold">
                          {l ? <span className="text-muted">{l.order}. </span> : null}
                          {l?.titleAr ?? lessonId}
                        </span>
                        <span className="shrink-0 text-sm text-muted">{wrong === 1 ? "خطأ واحد" : wrong === 2 ? "خطآن" : `${wrong} أخطاء`}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-muted">أجبت عن كل الأسئلة إجابة صحيحة. ممتاز!</p>
            )}
          </div>
        </div>
      </section>

      {mistakes.length > 0 && (
        <section className="card p-5" aria-labelledby="review-title">
          <h2 id="review-title" className="text-xl font-bold">
            راجع أخطاءك ({mistakes.length})
          </h2>
          <ol className="mt-4 space-y-3">
            {mistakes.map(({ it, given }) => (
              <li key={it.id} className="rounded-2xl border border-line p-4">
                <p className="text-sm font-semibold text-muted">{KIND_LABELS[it.kind].title}</p>
                <p className={`mt-1 text-lg ${it.kind === "recall" ? "" : "en"}`} dir={it.kind === "recall" ? undefined : "ltr"}>
                  {it.kind === "listen" ? it.audio : it.prompt}
                </p>
                <p className="mt-2 text-sm">
                  <span className="text-muted">إجابتك: </span>
                  <span className={`font-semibold text-danger ${given && !/[\u0600-\u06FF]/.test(given) ? "en" : ""}`}>{given?.trim() || "لم تُجب"}</span>
                </p>
                <p className="text-sm">
                  <span className="text-muted">الصحيح: </span>
                  <span className={`font-semibold text-success ${/[\u0600-\u06FF]/.test(it.answer) ? "" : "en"}`}>{it.answer}</span>
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <p className="text-sm text-muted">
        اختبار {bookName(book)} في المستوى <span className="en">{level}</span> ({LEVEL_NAMES[level]}). كل محاولة تأتي بأسئلة جديدة، وتُحفظ أفضل نتيجة على هذا
        الجهاز.
      </p>
    </div>
  );
}

function countLabel(n: number): string {
  if (n === 1) return "سؤال واحد";
  if (n === 2) return "سؤالان";
  if (n <= 10) return `${n} أسئلة`;
  return `${n} سؤالًا`;
}

/** The best score on a book's test, for the lesson list. */
export function BookTestChip({ level, book }: { level: Level; book: 1 | 2 }) {
  const hydrated = useHydrated();
  const rec = useBookTests()[bookKey(level, book)];
  if (!hydrated || !rec) return null;
  return (
    <span className={`en shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${rec.passedAt ? "bg-success-soft text-ink" : "bg-surface-2 text-muted"}`}>
      {rec.passedAt ? "✓ " : ""}
      {rec.best}%
    </span>
  );
}

/** On the progress page: every book's test, with the best score so far. */
export function BookTestSummary() {
  const hydrated = useHydrated();
  const records = useBookTests();
  if (!hydrated) return <div className="card h-40 animate-pulse bg-surface-2" aria-hidden="true" />;
  const passed = Object.values(records).filter((r) => r.passedAt).length;
  return (
    <div className="space-y-3">
      <p className="text-muted">
        نجحت في <span className="en font-semibold text-ink">{passed}</span> من <span className="en">{LEVELS.length * 2}</span> كتابًا. في نهاية كل كتاب اختبار
        قصير يقيس ما تذكّرته من دروسه.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {LEVELS.flatMap((level) =>
          ([1, 2] as const).map((book) => {
            const rec = records[bookKey(level, book)];
            return (
              <li key={`${level}-${book}`}>
                <Link href={testHref(level, book)} className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 hover:border-ink">
                  <span>
                    <span className="en font-semibold">{level}</span> <span className="text-sm text-muted">{bookName(book)}</span>
                  </span>
                  {rec ? (
                    <span className={`en rounded-full px-2 py-0.5 text-xs font-bold ${rec.passedAt ? "bg-success-soft" : "bg-surface-2 text-muted"}`}>
                      {rec.passedAt ? "✓ " : ""}
                      {rec.best}%
                    </span>
                  ) : (
                    <span className="text-xs text-muted">لم تختبر</span>
                  )}
                </Link>
              </li>
            );
          }),
        )}
      </ul>
    </div>
  );
}
