"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useTTS } from "@/hooks/use-tts";
import type { Lesson } from "@/lib/lesson-schema";
import { segmentText } from "@/lib/words";

export function ReadStep({ lesson }: { lesson: Lesson }) {
  const tts = useTTS();
  const [selected, setSelected] = useState<number | null>(null);
  const paragraphs = useMemo(
    () => lesson.text.split(/\n\s*\n/).map((p) => segmentText(p, lesson.words)),
    [lesson.text, lesson.words],
  );
  const word = selected !== null ? lesson.words[selected] : null;

  const choose = (i: number) => {
    setSelected(i);
    const w = lesson.words[i];
    tts.speak(`${w.word}. ${w.example}`, { id: `word-${i}` });
  };

  return (
    <div className="space-y-4">
      <p className="text-muted">اقرأ النص بصوت عالٍ. الكلمات الجديدة مظلّلة بكل صيغها؛ المس أي كلمة لترى معناها ومثالًا عليها وتسمع نطقها.</p>
      <div className="en space-y-4 rounded-xl bg-surface-2 p-4 text-lg leading-9 sm:p-6">
        {paragraphs.map((segments, pi) => (
          <p key={pi}>
            {segments.map((seg, si) =>
              seg.type === "text" ? (
                <span key={si}>{seg.text}</span>
              ) : (
                <button
                  key={si}
                  type="button"
                  className="word-hl"
                  aria-pressed={selected === seg.wordIndex}
                  aria-haspopup="dialog"
                  onClick={() => choose(seg.wordIndex)}
                >
                  {seg.text}
                </button>
              ),
            )}
          </p>
        ))}
      </div>

      {word && selected !== null && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="word-sheet-title"
          className="card fixed inset-x-3 bottom-20 z-40 md:bottom-3 mx-auto max-w-lg p-4 shadow-2xl lg:sticky lg:inset-x-auto lg:bottom-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 id="word-sheet-title" className="en text-2xl font-bold">
                {word.word}
              </h3>
              {word.forms.length > 0 && <p className="en text-sm text-muted">{word.forms.join(" · ")}</p>}
            </div>
            <button type="button" className="btn btn-ghost btn-sm" aria-label="إغلاق" onClick={() => setSelected(null)}>
              <Icon name="x" />
            </button>
          </div>
          <p className="mt-2 text-lg font-semibold">{word.meaningAr}</p>
          <p className="en mt-2 rounded-lg bg-surface-2 p-3">{word.example}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {tts.supported && (
              <>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => tts.speak(word.word, { id: `w-${selected}` })}>
                  <Icon name="volume" />
                  الكلمة
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => tts.speak(word.example, { id: `e-${selected}` })}>
                  <Icon name="volume" />
                  المثال
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
