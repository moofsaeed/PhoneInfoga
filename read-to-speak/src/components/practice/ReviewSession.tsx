"use client";

import Link from "next/link";
import { useState } from "react";
import { DictationField } from "@/components/ui/DictationField";
import { Icon } from "@/components/ui/Icon";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { recordReview, useHydrated, usePracticeStats } from "@/hooks/use-progress";
import { XP, type DueWord } from "@/lib/progress/practice";

export type ReviewWord = { word: string; forms: string[]; meaningAr: string; example: string };
export type ReviewLessons = Record<string, { level: string; titleAr: string; words: ReviewWord[] }>;

type Card = DueWord & { info: ReviewWord; level: string; lessonTitle: string };

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z' -]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** True when the answer contains the word or one of its forms as a whole word. */
export function answerMatches(answer: string, info: Pick<ReviewWord, "word" | "forms">): boolean {
  const said = ` ${normalize(answer)} `;
  return [info.word, ...info.forms].some((f) => f && said.includes(` ${normalize(f)} `));
}

/**
 * Spaced retrieval: the learner sees the Arabic meaning, recalls the English word (typed or said),
 * then checks it, hears it and grades themself. Remembered words come back later and later
 * (1, 3, 7, 16, 35 days); forgotten ones come back tomorrow.
 */
export function ReviewSession({ lessons }: { lessons: ReviewLessons }) {
  const hydrated = useHydrated();
  const stats = usePracticeStats();
  // The queue is fixed when the session starts: grading a word must not reshuffle the cards.
  const [queue, setQueue] = useState<Card[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [remembered, setRemembered] = useState(0);

  if (hydrated && queue === null) {
    const cards: Card[] = [];
    for (const d of stats.due) {
      const lesson = lessons[d.lessonId];
      const info = lesson?.words.find((w) => w.word === d.word);
      if (lesson && info) cards.push({ ...d, info, level: lesson.level, lessonTitle: lesson.titleAr });
    }
    setQueue(cards.slice(0, 20));
  }

  if (!hydrated || queue === null) return <div className="card h-64 animate-pulse bg-surface-2" aria-hidden="true" />;

  if (queue.length === 0) {
    return (
      <div className="card p-6 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-success-soft text-success">
          <Icon name="check" className="h-9 w-9" />
        </span>
        <h2 className="mt-3 text-2xl font-bold">لا توجد كلمات للمراجعة الآن</h2>
        <p className="mt-2 text-muted">
          {stats.wordsUsed === 0
            ? "كل كلمة تقولها في خطوتَي «تحدّث» و«حاور» تدخل المراجعة من اليوم التالي."
            : stats.nextDue
              ? `موعد المراجعة القادمة: ${formatDay(stats.nextDue)}.`
              : "أحسنت، أنهيت مراجعة اليوم."}
        </p>
        <Link href="/lessons" className="btn btn-primary mt-4">
          تابع الدروس
          <Icon name="next" />
        </Link>
      </div>
    );
  }

  if (index >= queue.length) {
    return (
      <div className="card glow p-6 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent text-accent-ink">
          <Icon name="trophy" className="h-9 w-9" />
        </span>
        <h2 className="mt-3 text-2xl font-bold">أنهيت المراجعة!</h2>
        <p className="mt-2 text-muted">
          تذكّرت {remembered} من {queue.length}. كسبت <span className="en font-semibold text-ink">+{queue.length * XP.review} XP</span>.
          الكلمات التي نسيتها تعود غدًا، والباقي بعد أيام أطول.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/" className="btn btn-primary">
            إلى الرئيسية
          </Link>
          <Link href="/lessons" className="btn btn-secondary">
            الدروس
          </Link>
        </div>
      </div>
    );
  }

  const card = queue[index];
  const correct = answer.trim() !== "" && answerMatches(answer, card.info);

  const grade = (ok: boolean) => {
    recordReview(card.lessonId, card.word, ok);
    if (ok) setRemembered((n) => n + 1);
    setIndex((i) => i + 1);
    setAnswer("");
    setRevealed(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label="تقدّم المراجعة" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={index}>
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>
        <span className="en text-sm text-muted">
          {index + 1} / {queue.length}
        </span>
      </div>

      <article className="card hero-card p-5 sm:p-8" aria-live="polite">
        <p className="text-sm text-muted">
          <span className="en">{card.level}</span> · {card.lessonTitle}
        </p>
        <p className="mt-2 text-sm font-medium text-muted">ما الكلمة الإنجليزية التي معناها:</p>
        <p className="mt-1 text-3xl font-bold sm:text-4xl">{card.info.meaningAr}</p>

        {!revealed ? (
          <form
            className="mt-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              setRevealed(true);
            }}
          >
            <DictationField value={answer} onChange={setAnswer} label="اكتب الكلمة أو قلها" rows={1} maxLength={200} />
            <button type="submit" className="btn btn-primary w-full sm:w-auto">
              <Icon name="eye" />
              {answer.trim() ? "تحقّق" : "أظهر الإجابة"}
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            {answer.trim() !== "" && (
              <p role="status" className={`rounded-xl px-3 py-2 font-semibold ${correct ? "bg-success-soft" : "bg-danger-soft"}`}>
                {correct ? "✓ صحيح!" : "ليست هي. انظر الإجابة:"}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <p className="en font-display text-4xl font-bold">{card.info.word}</p>
              <SpeakButton text={card.info.word} id={`review-${card.word}`} label="استمع" compact />
            </div>
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="en">{card.info.example}</p>
              <div className="mt-2">
                <SpeakButton text={card.info.example} id={`review-ex-${card.word}`} label="استمع للمثال" compact variant="ghost" />
              </div>
            </div>
            <p className="text-sm text-muted">قبل أن تكمل: قل بصوتك جملة من عندك فيها الكلمة. الاسترجاع بصوتك يثبّتها أكثر.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <button type="button" className="btn btn-success" onClick={() => grade(true)}>
                <Icon name="check" />
                تذكّرتها
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => grade(false)}>
                <Icon name="refresh" />
                لم أتذكّرها، أعدها غدًا
              </button>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}

function formatDay(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("ar", { weekday: "long", day: "numeric", month: "long" });
}
