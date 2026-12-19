import { bookKey, type BookTestRecords } from "@/lib/book-test/build";
import { LEVELS, type Level } from "@/lib/lesson-schema";
import { STEP_IDS } from "./steps";
import type { ProgressState } from "./store";
import type { PracticeStats } from "./practice";

/** What the dashboard needs to know about a lesson. */
export type LessonRef = { id: string; titleAr: string; title: string; level: Level; book: 1 | 2; order: number };

/** Rough time a step takes; the lesson page says the same ("about 30 minutes" for six steps). */
export const MINUTES_PER_STEP = 5;

const rank = (l: LessonRef) => LEVELS.indexOf(l.level) * 1000 + l.book * 100 + l.order;
export const byCourseOrder = (a: LessonRef, b: LessonRef) => rank(a) - rank(b);

const isDone = (state: ProgressState, id: string) => {
  const p = state.lessons[id];
  return !!p && STEP_IDS.every((s) => p.steps[s]);
};

export type ContinuePick = {
  lesson: LessonRef;
  /** "resume": a started lesson; "next": the next lesson in the course; "start": the learner has not begun. */
  kind: "resume" | "next" | "start";
  stepsDone: number;
  minutesLeft: number;
};

/**
 * The one lesson to show on the "continue" card:
 * the most recently touched unfinished lesson; else the lesson after the last one finished;
 * else the first lesson of the suggested level (or of the course).
 */
export function pickContinue(state: ProgressState, lessons: readonly LessonRef[], suggested?: Level | null): ContinuePick | null {
  const sorted = [...lessons].sort(byCourseOrder);
  if (!sorted.length) return null;
  const known = new Map(sorted.map((l) => [l.id, l]));
  const touched = Object.entries(state.lessons)
    .filter(([id]) => known.has(id))
    .sort(([, a], [, b]) => b.updatedAt - a.updatedAt);

  const pick = (lesson: LessonRef, kind: ContinuePick["kind"]): ContinuePick => {
    const p = state.lessons[lesson.id];
    const stepsDone = p ? STEP_IDS.filter((s) => p.steps[s]).length : 0;
    return { lesson, kind, stepsDone, minutesLeft: (STEP_IDS.length - stepsDone) * MINUTES_PER_STEP };
  };

  const open = touched.find(([id]) => !isDone(state, id));
  if (open) return pick(known.get(open[0])!, "resume");

  if (touched.length) {
    const last = known.get(touched[0][0])!;
    const after = sorted.slice(sorted.indexOf(last) + 1).find((l) => !isDone(state, l.id));
    const anyLeft = after ?? sorted.find((l) => !isDone(state, l.id));
    return anyLeft ? pick(anyLeft, "next") : null;
  }

  const start = (suggested && sorted.find((l) => l.level === suggested)) || sorted[0];
  return pick(start, "start");
}

/** Books whose ten lessons are all finished and whose test is not passed yet. */
export function readyBookTests(state: ProgressState, lessons: readonly LessonRef[], tests: BookTestRecords): { level: Level; book: 1 | 2 }[] {
  const out: { level: Level; book: 1 | 2 }[] = [];
  for (const level of LEVELS) {
    for (const book of [1, 2] as const) {
      const inBook = lessons.filter((l) => l.level === level && l.book === book);
      if (inBook.length && inBook.every((l) => isDone(state, l.id)) && !tests[bookKey(level, book)]?.passedAt) out.push({ level, book });
    }
  }
  return out;
}

export type Recommendation = { id: string; title: string; reason: string; href: string; icon: "cards" | "tests" | "target" | "chat" };

/** A short, rule-based list of next actions, most useful first. Every item links to a page that works. */
export function recommendations(input: {
  stats: PracticeStats;
  ready: { level: Level; book: 1 | 2 }[];
  hasPlacement: boolean;
  testHref: (level: Level, book: 1 | 2) => string;
}): Recommendation[] {
  const { stats, ready, hasPlacement } = input;
  const out: Recommendation[] = [];
  if (stats.due.length) {
    out.push({
      id: "review",
      title: `راجع ${stats.due.length} ${stats.due.length === 1 ? "كلمة" : "كلمات"}`,
      reason: "المراجعة في موعدها تثبّت الكلمة في الذاكرة الطويلة.",
      href: "/review",
      icon: "cards",
    });
  }
  for (const r of ready.slice(0, 1)) {
    out.push({
      id: `test-${r.level}-${r.book}`,
      title: `اختبار نهاية ${r.book === 1 ? "الكتاب الأول" : "الكتاب الثاني"} في ${r.level}`,
      reason: "أنهيت دروس الكتاب كلها. الاختبار يُظهر ما بقي معك منها.",
      href: input.testHref(r.level, r.book),
      icon: "tests",
    });
  }
  if (!hasPlacement && stats.lessonsDone < 2) {
    out.push({
      id: "placement",
      title: "حدّد مستواك (اختياري)",
      reason: "عشر دقائق تقريبًا تقترح عليك المستوى المناسب للبدء.",
      href: "/placement",
      icon: "target",
    });
  }
  return out.slice(0, 3);
}
