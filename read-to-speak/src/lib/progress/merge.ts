import { SQUARES_PER_WORD, type LessonProgress, type ProgressState } from "./store";

/**
 * Merges two copies of one lesson's progress (this device and the account) without losing work:
 * - word squares: the higher count per word;
 * - finished steps and shadowed sentences: the union of both;
 * - chat, current step and quiz answers: from the copy changed most recently
 *   (quiz answers missing there are kept from the other copy);
 * - updatedAt: the later of the two.
 */
export function mergeLesson(a: LessonProgress, b: LessonProgress): LessonProgress {
  const [older, newer] = a.updatedAt > b.updatedAt ? [b, a] : [a, b];

  const wordUses: Record<string, number> = { ...older.wordUses };
  for (const [word, n] of Object.entries(newer.wordUses)) {
    wordUses[word] = Math.min(SQUARES_PER_WORD, Math.max(wordUses[word] ?? 0, n));
  }

  const steps: LessonProgress["steps"] = { ...older.steps };
  for (const [step, done] of Object.entries(newer.steps) as [keyof LessonProgress["steps"], boolean | undefined][]) {
    steps[step] = Boolean(steps[step] || done);
  }

  return {
    steps,
    currentStep: newer.currentStep,
    wordUses,
    shadowDone: [...new Set([...older.shadowDone, ...newer.shadowDone])].sort((x, y) => x - y),
    quizAnswers: { ...older.quizAnswers, ...newer.quizAnswers },
    chat: newer.chat,
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

/** Merges any number of progress states, lesson by lesson. */
export function mergeStates(...states: ProgressState[]): ProgressState {
  const lessons: ProgressState["lessons"] = {};
  for (const s of states) {
    for (const [id, lesson] of Object.entries(s.lessons)) {
      lessons[id] = lessons[id] ? mergeLesson(lessons[id], lesson) : lesson;
    }
  }
  return { version: 1, lessons };
}

/** True when two lesson records hold the same data, whatever their key order (Postgres jsonb reorders keys). */
export function sameLesson(a: LessonProgress | undefined, b: LessonProgress | undefined): boolean {
  return canonical(a ?? null) === canonical(b ?? null);
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}
