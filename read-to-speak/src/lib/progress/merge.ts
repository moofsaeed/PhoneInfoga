import { SQUARES_PER_WORD, type LessonProgress, type ProgressState } from "./store";

/**
 * Merges two copies of one lesson's progress (this device and the account) without losing work:
 * - word squares: the higher count per word;
 * - finished steps and shadowed sentences: the union of both;
 * - chat, current step and quiz answers: from the copy changed most recently
 *   (quiz answers missing there are kept from the other copy);
 * - word reviews: per word, the copy reviewed more often (ties: the later due date);
 * - points per day: the higher number per day;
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

  const wordReview: LessonProgress["wordReview"] = { ...older.wordReview };
  for (const [word, r] of Object.entries(newer.wordReview)) {
    const o = wordReview[word];
    if (!o || r.reps > o.reps || (r.reps === o.reps && r.due >= o.due)) wordReview[word] = r;
  }

  const dayXp: Record<string, number> = { ...older.dayXp };
  for (const [day, n] of Object.entries(newer.dayXp)) dayXp[day] = Math.max(dayXp[day] ?? 0, n);

  return {
    steps,
    currentStep: newer.currentStep,
    wordUses,
    shadowDone: [...new Set([...older.shadowDone, ...newer.shadowDone])].sort((x, y) => x - y),
    quizAnswers: { ...older.quizAnswers, ...newer.quizAnswers },
    chat: newer.chat,
    wordReview,
    dayXp,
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

/**
 * The copy a signed-in learner works from after loading the account: the account copy, except
 * that lessons changed on this device and not uploaded yet (`dirty`) are merged in, and lessons
 * reset here and not deleted on the account yet (`removed`) stay gone. Lessons that are only in
 * this device's cache are not brought back: the account dropped them (reset on another device).
 */
export function reconcileWithAccount(
  remote: ProgressState,
  local: ProgressState,
  dirty: Iterable<string>,
  removed: Iterable<string>,
): ProgressState {
  const lessons: ProgressState["lessons"] = { ...remote.lessons };
  for (const id of removed) delete lessons[id];
  for (const id of dirty) {
    const mine = local.lessons[id];
    if (mine) lessons[id] = lessons[id] ? mergeLesson(lessons[id], mine) : mine;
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
