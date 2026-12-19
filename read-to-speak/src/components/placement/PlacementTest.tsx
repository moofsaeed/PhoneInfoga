"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { savePlacement, usePlacement } from "@/hooks/use-placement";
import { useHydrated } from "@/hooks/use-progress";
import { useTTS } from "@/hooks/use-tts";
import type { Level } from "@/lib/lesson-schema";
import { LEVEL_NAMES } from "@/lib/level-names";
import { BLOCK_SIZE, nextStep, passed, pickBlock, replacementFor, type BlockResult, type PlacementResult, type ShownItem } from "@/lib/placement/engine";
import { LEVEL_CAN_DO, SELF_ASSESSMENT } from "@/lib/placement/levels";

type Phase = { name: "intro" } | { name: "self" } | { name: "test" } | { name: "result"; result: PlacementResult };

const SKILL_AR = { vocabulary: "مفردات", grammar: "قواعد", reading: "قراءة", listening: "استماع" } as const;

/** The first lesson of each level (free to open), to send the learner straight to their level. */
export type LevelStarts = Partial<Record<Level, string>>;

export function PlacementTest({ starts }: { starts: LevelStarts }) {
  const hydrated = useHydrated();
  const saved = usePlacement();
  const tts = useTTS();
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const [start, setStart] = useState<Level>("A1");
  const [results, setResults] = useState<BlockResult[]>([]);
  const [block, setBlock] = useState<ShownItem[]>([]);
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [audioOff, setAudioOff] = useState(false);
  const [plays, setPlays] = useState(0);

  const canListen = tts.supported && !audioOff;

  function begin(level: Level) {
    setStart(level);
    setResults([]);
    setBlock(pickBlock(level, { canListen }));
    setIndex(0);
    setCorrect(0);
    setChoice(null);
    setPlays(0);
    setPhase({ name: "test" });
  }

  function submit(answer: string | null) {
    const item = block[index];
    const right = answer !== null && answer === item.answer;
    const nowCorrect = correct + (right ? 1 : 0);
    tts.stop();
    setChoice(null);
    setPlays(0);
    if (index + 1 < block.length) {
      setCorrect(nowCorrect);
      setIndex(index + 1);
      return;
    }
    const done = [...results, { level: item.level, correct: nowCorrect, total: block.length }];
    const step = nextStep(start, done);
    setResults(done);
    setCorrect(0);
    setIndex(0);
    if (step.done) {
      const result: PlacementResult = { level: step.level, mastered: step.mastered, at: new Date().toISOString().slice(0, 10), results: done };
      savePlacement(result);
      setPhase({ name: "result", result });
      window.scrollTo({ top: 0 });
    } else {
      setBlock(pickBlock(step.level, { canListen }));
    }
  }

  /** The learner cannot hear the audio: swap this question for a written one and stop using audio. */
  function noAudio() {
    tts.stop();
    setAudioOff(true);
    const item = block[index];
    const swap = replacementFor(item, block);
    setBlock(swap ? block.map((b, i) => (i === index ? swap : b)) : block.filter((_, i) => i !== index));
    setPlays(0);
    setChoice(null);
  }

  if (!hydrated) return <div className="card h-72 animate-pulse bg-surface-2" aria-hidden="true" />;

  /* ---------------- intro ---------------- */
  if (phase.name === "intro") {
    return (
      <div className="space-y-6">
        {saved && <SavedResult result={saved} starts={starts} />}
        <section className="hero-card p-6 sm:p-8">
          <h2 className="text-2xl font-bold">{saved ? "تريد إعادة الاختبار؟" : "اعرف مستواك في عشر دقائق"}</h2>
          <ul className="mt-4 space-y-2 text-muted">
            <li className="flex gap-2">
              <Icon name="check" className="mt-1 h-5 w-5 shrink-0 text-success" />
              اختياري تمامًا: يمكنك تخطّيه والبدء من أي مستوى تريده.
            </li>
            <li className="flex gap-2">
              <Icon name="check" className="mt-1 h-5 w-5 shrink-0 text-success" />
              اختبار متكيّف: يرتفع مستوى الأسئلة إذا أجبت جيدًا، وينخفض إذا وجدتها صعبة. في الغالب من 10 إلى 20 سؤالًا.
            </li>
            <li className="flex gap-2">
              <Icon name="check" className="mt-1 h-5 w-5 shrink-0 text-success" />
              يقيس المفردات والقواعد والقراءة والاستماع. شغّل الصوت لأسئلة الاستماع.
            </li>
            <li className="flex gap-2">
              <Icon name="check" className="mt-1 h-5 w-5 shrink-0 text-success" />
              لا تخمّن: إذا لم تعرف الإجابة اضغط «لا أعرف»، فهذا يجعل النتيجة أدق.
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary text-lg" onClick={() => setPhase({ name: "self" })}>
              ابدأ الاختبار
              <Icon name="next" />
            </button>
            <Link href="/lessons" className="btn btn-secondary text-lg">
              تخطَّ واختر بنفسك
            </Link>
          </div>
        </section>
      </div>
    );
  }

  /* ---------------- self-assessment ---------------- */
  if (phase.name === "self") {
    return (
      <section className="card p-6" aria-labelledby="self-title">
        <p className="text-sm font-semibold text-muted">قبل أن نبدأ</p>
        <h2 id="self-title" className="mt-1 text-2xl font-bold">
          أي جملة تصف إنجليزيتك الآن؟
        </h2>
        <p className="mt-1 text-muted">نبدأ الأسئلة من هنا، ثم يعدّل الاختبار المستوى حسب إجاباتك.</p>
        <ul className="mt-5 grid gap-2">
          {SELF_ASSESSMENT.map((s) => (
            <li key={s.label}>
              <button type="button" onClick={() => begin(s.start)} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-start font-semibold transition-colors hover:border-accent hover:bg-accent-soft">
                {s.label}
                <Icon name="next" className="h-5 w-5 shrink-0 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  /* ---------------- result ---------------- */
  if (phase.name === "result") {
    return (
      <div className="space-y-6">
        <SavedResult result={phase.result} starts={starts} fresh />
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-ghost" onClick={() => setPhase({ name: "self" })}>
            <Icon name="refresh" />
            أعد الاختبار
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- a question ---------------- */
  const item = block[index];
  if (!item) return null;
  const stage = results.length + 1;
  const listening = item.skill === "listening";
  return (
    <section className="card overflow-hidden" aria-labelledby="q-title">
      <div className="border-b border-line bg-surface-2 px-5 py-3">
        <div className="flex items-center justify-between gap-2 text-sm font-semibold">
          <span>
            المرحلة {stage} · السؤال {index + 1} من {block.length}
          </span>
          <span className="chip">{SKILL_AR[item.skill]}</span>
        </div>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {block.map((b, i) => (
            <span key={b.id} className={`h-1.5 flex-1 rounded-full ${i < index ? "bg-ink" : i === index ? "bg-accent" : "bg-line"}`} />
          ))}
        </div>
      </div>

      <div className="space-y-4 p-5">
        {item.promptAr && <p className="text-muted">{item.promptAr}</p>}

        {item.passage && <p className="en rounded-2xl border border-line bg-surface-2 p-4 text-lg leading-relaxed">{item.passage}</p>}

        {listening && item.audio && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setPlays((n) => n + 1);
                tts.speak(item.audio!, { id: `placement-${item.id}`, rateFactor: item.level === "Pre-A1" || item.level === "A1" ? 0.9 : 1 });
              }}
            >
              <Icon name={tts.speakingId === `placement-${item.id}` ? "volume" : "play"} />
              {plays === 0 ? "استمع" : "استمع مرة أخرى"}
            </button>
            <button type="button" className="min-h-11 text-sm text-muted underline underline-offset-4" onClick={noAudio}>
              لا أسمع الصوت؟ استبدله بسؤال مكتوب
            </button>
          </div>
        )}

        <h2 id="q-title" className="en text-xl font-semibold sm:text-2xl" dir="ltr">
          {item.prompt}
        </h2>

        <fieldset>
          <legend className="sr-only">اختر إجابة</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {item.shuffled.map((opt) => {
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
          {listening && plays === 0 && <p className="mt-2 text-sm text-muted">استمع أولًا، ثم اختر الإجابة.</p>}
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button type="button" className="btn btn-ghost" onClick={() => submit(null)}>
            لا أعرف
          </button>
          <button type="button" className="btn btn-primary" disabled={choice === null} onClick={() => submit(choice)}>
            التالي
            <Icon name="next" />
          </button>
        </div>
      </div>
    </section>
  );
}

/** The recommended level, what it means, the score per stage, and where to start. */
function SavedResult({ result, starts, fresh = false }: { result: PlacementResult; starts: LevelStarts; fresh?: boolean }) {
  const lessonId = starts[result.level];
  const date = new Date(`${result.at}T12:00:00`).toLocaleDateString("ar", { year: "numeric", month: "long", day: "numeric" });
  return (
    <section className="card glow overflow-hidden" aria-labelledby="result-title">
      <div className="hero-band p-6 sm:p-8">
        <p className="font-semibold text-muted">{fresh ? "انتهى الاختبار. مستواك المقترح:" : `نتيجتك السابقة (${date}): مستواك المقترح`}</p>
        <h2 id="result-title" className="mt-2 flex flex-wrap items-baseline gap-3">
          <span className="en font-display text-5xl font-bold sm:text-6xl">{result.level}</span>
          <span className="text-2xl font-bold">{LEVEL_NAMES[result.level]}</span>
        </h2>
        <p className="mt-3 max-w-2xl text-lg">{LEVEL_CAN_DO[result.level]}</p>
        <p className="mt-2 max-w-2xl text-muted">
          {result.mastered
            ? "أجبت جيدًا حتى في أعلى مستوى. ابدأ من C1 لتصقل لغتك، أو اختر أي كتاب يهمّك."
            : result.level === "Pre-A1"
              ? "ابدأ من المستوى التمهيدي: كلمات وجمل قصيرة جدًا تبني عليها كل ما بعدها."
              : "هذا أول مستوى لم تُتقنه بعد، فهو المكان المناسب لتتعلّم فيه أكثر. يمكنك دائمًا الانتقال لمستوى آخر."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {lessonId && (
            <Link href={`/lesson/${lessonId}`} className="btn btn-primary text-lg">
              ابدأ أول درس في {LEVEL_NAMES[result.level]}
              <Icon name="next" />
            </Link>
          )}
          <Link href={`/lessons#level-${result.level}`} className="btn btn-secondary text-lg">
            دروس المستوى <span className="en">{result.level}</span>
          </Link>
        </div>
      </div>
      {result.results.length > 0 && (
        <div className="p-5">
          <h3 className="font-bold">نتيجتك في كل مرحلة</h3>
          <ol className="mt-3 space-y-2">
            {result.results.map((r, i) => (
              <li key={`${r.level}-${i}`} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3">
                <span className="en font-semibold">{r.level}</span>
                <span className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
                  <span className={`block h-full rounded-full ${passed(r) ? "bg-success" : "bg-accent"}`} style={{ width: `${(r.correct / Math.max(1, r.total)) * 100}%` }} />
                </span>
                <span className="text-sm text-muted">
                  <span className="en">
                    {r.correct}/{r.total}
                  </span>{" "}
                  {passed(r) ? "متقَن" : "تحتاج تدريبًا"}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted">
            المرحلة تُعدّ متقنة عند {Math.ceil(BLOCK_SIZE * 0.8)} إجابات صحيحة من {BLOCK_SIZE}. الاختبار مؤشّر سريع وليس شهادة رسمية.
          </p>
        </div>
      )}
    </section>
  );
}

/** A small "your level" mark for the level lists. */
export function SuggestedLevelChip({ level }: { level: Level }) {
  const hydrated = useHydrated();
  const saved = usePlacement();
  if (!hydrated || saved?.level !== level) return null;
  return (
    <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-ink">
      <Icon name="target" className="me-1 inline h-3.5 w-3.5" />
      مستواك
    </span>
  );
}

/** On the lessons page: the suggested level, or an invitation to the optional test. */
export function PlacementBanner({ starts }: { starts: LevelStarts }) {
  const hydrated = useHydrated();
  const saved = usePlacement();
  if (!hydrated) return <div className="card h-20 animate-pulse bg-surface-2" aria-hidden="true" />;
  if (saved) {
    const lessonId = starts[saved.level];
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3 border-accent/50 p-4">
        <p className="flex items-center gap-2 font-semibold">
          <Icon name="target" className="h-6 w-6 shrink-0 text-accent" />
          <span>
            مستواك المقترح: <span className="en font-display text-xl">{saved.level}</span> <span className="font-normal text-muted">{LEVEL_NAMES[saved.level]}</span>
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          {lessonId && (
            <Link href={`/lesson/${lessonId}`} className="btn btn-primary btn-sm">
              ابدأ من مستواك
            </Link>
          )}
          <Link href="/placement" className="btn btn-ghost btn-sm">
            أعد الاختبار
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <p className="flex items-center gap-2">
        <Icon name="target" className="h-6 w-6 shrink-0 text-accent" />
        <span>
          <span className="font-semibold">لا تعرف من أين تبدأ؟</span> <span className="text-muted">اختبار تحديد المستوى اختياري ويستغرق نحو عشر دقائق.</span>
        </span>
      </p>
      <Link href="/placement" className="btn btn-secondary btn-sm">
        حدّد مستواك
      </Link>
    </div>
  );
}

