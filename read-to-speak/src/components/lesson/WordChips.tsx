"use client";

import type { LessonWord } from "@/lib/lesson-schema";
import { SQUARES_PER_WORD } from "@/lib/progress/store";

/** Compact reminder of the target words and how often each was used (shown in steps 5 and 6). */
export function WordChips({ words, uses }: { words: LessonWord[]; uses: Record<string, number> }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface-2 p-3">
      <p className="text-sm font-semibold">استخدم هذه الكلمات في كلامك:</p>
      <ul className="mt-2 flex flex-wrap gap-2" aria-label="الكلمات المستهدفة وعدد مرات استخدامها">
        {words.map((w) => {
          const n = Math.min(uses[w.word] ?? 0, SQUARES_PER_WORD);
          const full = n >= SQUARES_PER_WORD;
          return (
            <li
              key={w.word}
              className={`en inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${
                full ? "border-success bg-success-soft" : n > 0 ? "border-accent bg-accent-soft" : "border-line bg-surface"
              }`}
            >
              {w.word}
              <span className="font-normal text-muted" aria-label={`استُخدمت ${n} من ${SQUARES_PER_WORD}`}>
                {n}/{SQUARES_PER_WORD}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
