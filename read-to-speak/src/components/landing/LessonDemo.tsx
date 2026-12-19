"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useTTS } from "@/hooks/use-tts";
import { countWordUses, segmentText, type WordLike } from "@/lib/words";

export type DemoWord = WordLike & { meaningAr: string };

/**
 * A working sample of a real lesson: listen to two sentences, tap a new word to see its meaning,
 * then say the word aloud. The square fills when the browser hears it, as in the real word tracker.
 */
export function LessonDemo({ lessonId, level, title, text, words }: { lessonId: string; level: string; title: string; text: string; words: DemoWord[] }) {
  const tts = useTTS();
  const [picked, setPicked] = useState<number>(0);
  const [said, setSaid] = useState<Set<number>>(new Set());
  const segments = useMemo(() => segmentText(text, words), [text, words]);
  const stt = useSpeechRecognition("en-US", (final) => {
    const w = words[picked];
    if (w && countWordUses(final, w) > 0) setSaid((s) => new Set(s).add(picked));
  });
  const word = words[picked];
  const heard = stt.listening ? stt.transcript : "";

  return (
    <div className="card overflow-hidden shadow-[0_24px_48px_-24px_rgb(var(--shadow)/0.35)]">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2 px-4 py-2.5">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span className="badge badge-accent en">{level}</span>
          {title}
        </p>
        <span className="text-xs text-muted">جرّب الآن</span>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          {tts.supported && (
            <button
              type="button"
              className="btn btn-primary shrink-0 rounded-full !px-0"
              style={{ width: 48, height: 48 }}
              onClick={() => (tts.speakingId === "demo" ? tts.stop() : tts.speak(text, { id: "demo" }))}
              aria-label={tts.speakingId === "demo" ? "أوقف الصوت" : "استمع إلى الجملتين"}
            >
              <Icon name={tts.speakingId === "demo" ? "stop" : "play"} className="h-5 w-5" />
            </button>
          )}
          <p className="en text-lg leading-9">
            {segments.map((seg, i) =>
              seg.type === "text" ? (
                <span key={i}>{seg.text}</span>
              ) : (
                <button
                  key={i}
                  type="button"
                  className="word-hl"
                  aria-pressed={picked === seg.wordIndex}
                  onClick={() => {
                    setPicked(seg.wordIndex);
                    tts.speak(words[seg.wordIndex].word, { id: `demo-w-${seg.wordIndex}` });
                  }}
                >
                  {seg.text}
                </button>
              ),
            )}
          </p>
        </div>

        {word && (
          <div className="rounded-2xl border border-line bg-surface-2 p-3" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>
                <span className="en text-lg font-bold">{word.word}</span>
                <span className="mx-2 text-muted">·</span>
                <span className="font-semibold">{word.meaningAr}</span>
              </p>
              {stt.supported ? (
                <button
                  type="button"
                  className={`btn btn-sm ${stt.listening ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => (stt.listening ? stt.stop() : (stt.reset(), stt.start()))}
                >
                  <Icon name={stt.listening ? "stop" : "mic"} className="h-4 w-4" />
                  {stt.listening ? "توقّف" : "قلها بصوتك"}
                </button>
              ) : (
                <span className="text-xs text-muted">ردّدها بصوت عالٍ</span>
              )}
            </div>
            {heard && <p className="en mt-2 text-sm text-muted">“{heard}”</p>}
          </div>
        )}

        <div>
          <p className="text-xs font-semibold text-muted">جدول الكلمات: يمتلئ عندما تقول الكلمة</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {words.map((w, i) => (
              <li key={w.word}>
                <button
                  type="button"
                  onClick={() => setPicked(i)}
                  aria-pressed={picked === i}
                  className={`en flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                    said.has(i) ? "border-success bg-success-soft text-success" : picked === i ? "border-accent" : "border-line"
                  }`}
                >
                  <span className={`h-3 w-3 rounded-[4px] ${said.has(i) ? "bg-success" : "border border-line-strong"}`} aria-hidden="true" />
                  {w.word}
                  {said.has(i) && <span className="sr-only">(قلتها)</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <Link href={`/lesson/${lessonId}`} className="btn btn-secondary w-full">
          افتح الدرس كاملًا مجانًا
          <Icon name="next" className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
