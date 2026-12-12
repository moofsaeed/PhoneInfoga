"use client";

import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useTTS } from "@/hooks/use-tts";
import type { Lesson } from "@/lib/lesson-schema";
import { matchPercent, splitSentences } from "@/lib/words";

interface Props {
  lesson: Lesson;
  done: number[];
  onToggle: (index: number) => void;
}

interface Attempt {
  heard: string;
  percent: number;
}

function scoreClass(p: number) {
  return p >= 80 ? "text-success" : p >= 50 ? "text-ink" : "text-danger";
}

export function ShadowStep({ lesson, done, onToggle }: Props) {
  const sentences = useMemo(() => splitSentences(lesson.text), [lesson.text]);
  const tts = useTTS();
  const [active, setActive] = useState<number | null>(null);
  const [attempts, setAttempts] = useState<Record<number, Attempt>>({});
  const [typed, setTyped] = useState<Record<number, string>>({});

  const activeRef = useRef<number | null>(null);

  const stt = useSpeechRecognition("en-US", (finalText) => {
    const current = activeRef.current;
    if (current !== null) {
      const heard = finalText.trim();
      setAttempts((a) => ({ ...a, [current]: { heard, percent: heard ? matchPercent(sentences[current], heard) : 0 } }));
    }
    activeRef.current = null;
    setActive(null);
  });

  const record = (i: number) => {
    if (active !== null) {
      stt.stop();
      return;
    }
    tts.stop();
    stt.reset();
    activeRef.current = i;
    setActive(i);
    stt.start();
  };

  return (
    <div className="space-y-5">
      <p className="text-muted">
        لكل جملة: استمع، ثم كرّرها بصوتك فورًا محاكيًا النطق والإيقاع. {stt.supported ? "سنقارن ما قلته بالجملة ونعرض نسبة الكلمات المطابقة." : ""}
      </p>
      {!stt.supported && (
        <p role="note" className="rounded-lg bg-surface-2 px-3 py-2 text-sm">
          متصفحك لا يدعم التعرّف على الكلام. ردّد الجملة بصوت عالٍ، ويمكنك كتابتها من الذاكرة لقياس دقّتك.
        </p>
      )}
      <p className="text-sm font-semibold" aria-live="polite">
        أنجزت {done.filter((i) => i < sentences.length).length} من {sentences.length} جمل
      </p>
      <ol className="space-y-3">
        {sentences.map((s, i) => {
          const isDone = done.includes(i);
          const attempt = attempts[i];
          const recording = active === i;
          return (
            <li key={i} className={`rounded-xl border-2 p-4 ${isDone ? "border-success bg-success-soft/40" : "border-line"}`}>
              <p className="en text-lg leading-8">
                <span className="text-muted">{i + 1}. </span>
                {s}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {tts.supported && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`استمع إلى الجملة ${i + 1}`}
                    aria-pressed={tts.speakingId === `s-${i}`}
                    onClick={() => (tts.speakingId === `s-${i}` ? tts.stop() : tts.speak(s, { id: `s-${i}` }))}
                  >
                    <Icon name={tts.speakingId === `s-${i}` ? "stop" : "volume"} />
                    {tts.speakingId === `s-${i}` ? "إيقاف" : "استمع"}
                  </button>
                )}
                {stt.supported && (
                  <button
                    type="button"
                    className={`btn btn-sm ${recording ? "btn-primary" : "btn-secondary"}`}
                    aria-pressed={recording}
                    disabled={active !== null && !recording}
                    aria-label={recording ? `إيقاف تسجيل الجملة ${i + 1}` : `كرّر الجملة ${i + 1} بصوتك`}
                    onClick={() => record(i)}
                  >
                    <Icon name={recording ? "stop" : "mic"} />
                    {recording ? "إيقاف" : "كرّر بصوتك"}
                  </button>
                )}
                <button
                  type="button"
                  className={`btn btn-sm ${isDone ? "btn-success" : "btn-ghost"}`}
                  aria-pressed={isDone}
                  aria-label={`الجملة ${i + 1} تمّت`}
                  onClick={() => onToggle(i)}
                >
                  <Icon name="check" />
                  {isDone ? "تمّت" : "علّمها كمنجزة"}
                </button>
              </div>

              {!stt.supported && (
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const heard = (typed[i] ?? "").trim();
                    if (heard) setAttempts((a) => ({ ...a, [i]: { heard, percent: matchPercent(s, heard) } }));
                  }}
                >
                  <label className="sr-only" htmlFor={`typed-${i}`}>
                    اكتب الجملة {i + 1} من الذاكرة
                  </label>
                  <input
                    id={`typed-${i}`}
                    className="field en"
                    dir="ltr"
                    value={typed[i] ?? ""}
                    onChange={(e) => setTyped((t) => ({ ...t, [i]: e.target.value }))}
                    placeholder="Type the sentence from memory"
                  />
                  <button type="submit" className="btn btn-secondary">
                    تحقّق
                  </button>
                </form>
              )}

              <div aria-live="polite">
                {recording && (
                  <p className="mt-3 text-sm">
                    <span className="font-semibold">{stt.listening ? "أستمع…" : "جارٍ التشغيل…"}</span>{" "}
                    <span className="en text-muted">{stt.transcript}</span>
                  </p>
                )}
                {!recording && attempt && (
                  <div className="mt-3 rounded-lg bg-surface-2 p-3 text-sm">
                    <p>
                      نسبة التطابق: <strong className={`text-base ${scoreClass(attempt.percent)}`}>{attempt.percent}%</strong>
                      {attempt.percent >= 80 ? " ممتاز!" : attempt.percent >= 50 ? " جيّد، حاول مرة أخرى للأفضل." : " استمع مرة أخرى ثم أعد المحاولة."}
                    </p>
                    <p className="mt-1">
                      ما سمعناه: <span className="en">{attempt.heard || "لم نسمع شيئًا"}</span>
                    </p>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {stt.error && active === null && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm">
          {stt.error}
        </p>
      )}
    </div>
  );
}
