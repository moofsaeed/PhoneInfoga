import type { LessonWord } from "./lesson-schema";
import { countWordUses } from "./words";

/** Uses of each target word (by base word) in a piece of learner speech/text. */
export function countUses(text: string, words: LessonWord[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const w of words) {
    const n = countWordUses(text, w);
    if (n > 0) out[w.word] = n;
  }
  return out;
}
