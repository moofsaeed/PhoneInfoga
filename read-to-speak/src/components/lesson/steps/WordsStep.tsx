"use client";

import { SpeakButton } from "@/components/ui/SpeakButton";
import type { Lesson } from "@/lib/lesson-schema";

export function WordsStep({ lesson }: { lesson: Lesson }) {
  return (
    <div className="space-y-4">
      <p className="text-muted">خمس كلمات ستستخدمها اليوم في كلامك. استمع لكل كلمة ومثالها، ثم قل المثال بصوت عالٍ مرّتين.</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {lesson.words.map((w, i) => (
          <li key={w.word} className="card flex flex-col gap-2 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="en text-2xl font-bold">{w.word}</h3>
              <span className="text-sm text-muted">{i + 1} / 5</span>
            </div>
            {w.forms.length > 0 && <p className="en text-sm text-muted">{w.forms.join(" · ")}</p>}
            <p className="text-lg font-semibold">{w.meaningAr}</p>
            <p className="en rounded-lg bg-surface-2 p-3">{w.example}</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-1">
              <SpeakButton text={w.word} id={`card-w-${i}`} label="الكلمة" ariaLabel={`استمع إلى نطق ${w.word}`} compact />
              <SpeakButton text={w.example} id={`card-e-${i}`} label="المثال" ariaLabel={`استمع إلى مثال ${w.word}`} compact />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
