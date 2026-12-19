import { STEP_IDS } from "./steps";
import type { LessonProgress, ProgressState } from "./store";

/**
 * Practice: points (XP), daily goal, streak, badges and spaced word review.
 * Everything here is derived from the progress state, so it syncs with the account through the
 * same lesson rows (see content/method-review.md for the research behind each choice).
 */

/** Days until the next review, by box. After the last box the word is "mastered" (still reviewed). */
export const REVIEW_INTERVALS = [1, 3, 7, 16, 35] as const;
export const MASTERED_BOX = REVIEW_INTERVALS.length - 1;

export const XP = { step: 10, square: 2, lessonDone: 20, review: 5 } as const;

export const DAILY_GOALS = [20, 40, 80] as const;
export const DEFAULT_DAILY_GOAL = 40;

export type WordReview = { box: number; due: string; reps: number; lapses: number };

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Adds whole days to a YYYY-MM-DD key (calendar arithmetic, safe across DST). */
export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + n));
  return date.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

/** Points one lesson is worth right now. */
export function lessonXp(p: LessonProgress): number {
  const steps = STEP_IDS.filter((s) => p.steps[s]).length;
  const squares = Object.values(p.wordUses).reduce((a, n) => a + n, 0);
  const reviews = Object.values(p.wordReview).reduce((a, r) => a + r.reps, 0);
  return steps * XP.step + squares * XP.square + (steps === STEP_IDS.length ? XP.lessonDone : 0) + reviews * XP.review;
}

/**
 * Runs on every change to a lesson: books the points gained (or taken back) today, and puts
 * words used in speech for the first time on the review schedule (first review tomorrow).
 */
export function applyPractice(prev: LessonProgress, next: LessonProgress, today: string): LessonProgress {
  let wordReview = next.wordReview;
  for (const [word, uses] of Object.entries(next.wordUses)) {
    if (uses > 0 && !wordReview[word]) {
      wordReview = { ...wordReview, [word]: { box: 0, due: addDays(today, REVIEW_INTERVALS[0]), reps: 0, lapses: 0 } };
    }
  }
  const withReview = wordReview === next.wordReview ? next : { ...next, wordReview };
  const delta = lessonXp(withReview) - lessonXp(prev);
  if (delta === 0) return withReview;
  const todayXp = Math.max(0, (withReview.dayXp[today] ?? 0) + delta);
  return { ...withReview, dayXp: { ...withReview.dayXp, [today]: todayXp } };
}

/** The next schedule of a word after a review. */
export function reviewWord(entry: WordReview, remembered: boolean, today: string): WordReview {
  if (!remembered) return { box: 0, due: addDays(today, REVIEW_INTERVALS[0]), reps: entry.reps + 1, lapses: entry.lapses + 1 };
  const box = Math.min(MASTERED_BOX, entry.box + 1);
  return { box, due: addDays(today, REVIEW_INTERVALS[box]), reps: entry.reps + 1, lapses: entry.lapses };
}

/**
 * Consecutive active days ending today (or yesterday, when today has no activity yet: the day is
 * not over). One missed day is forgiven per week: a single gap is bridged once, and the allowance
 * comes back after every 7 active days. Habit research shows one missed day does not undo a habit.
 */
export function streakLength(activeDays: ReadonlySet<string>, today: string): { days: number; frozeOn: string | null } {
  let cursor = activeDays.has(today) ? today : addDays(today, -1);
  let days = 0;
  let freezes = 1;
  let frozeOn: string | null = null;
  while (true) {
    if (activeDays.has(cursor)) {
      days++;
      if (days % 7 === 0) freezes = 1;
      cursor = addDays(cursor, -1);
      continue;
    }
    const before = addDays(cursor, -1);
    if (freezes > 0 && days > 0 && activeDays.has(before)) {
      freezes--;
      frozeOn ??= cursor;
      cursor = before;
      continue;
    }
    break;
  }
  return { days, frozeOn };
}

/** Level n starts at 25·n·(n−1) points: 0, 50, 150, 300, 500… */
export function levelFor(xp: number): { level: number; from: number; to: number } {
  let level = 1;
  while (25 * (level + 1) * level <= xp) level++;
  return { level, from: 25 * level * (level - 1), to: 25 * (level + 1) * level };
}

export type DueWord = { lessonId: string; word: string; review: WordReview };

export type PracticeStats = {
  xp: number;
  level: ReturnType<typeof levelFor>;
  todayXp: number;
  streak: number;
  /** The day the streak was saved by the weekly freeze, if any. */
  frozeOn: string | null;
  bestStreak: number;
  activeDays: number;
  lessonsStarted: number;
  lessonsDone: number;
  wordsUsed: number;
  wordsMastered: number;
  reviewsDone: number;
  due: DueWord[];
  /** The next day something is due, when nothing is due today. */
  nextDue: string | null;
  /** Points per day for the last 7 days, oldest first. */
  week: { day: string; xp: number }[];
};

export function computeStats(state: ProgressState, today: string = dayKey()): PracticeStats {
  const perDay = new Map<string, number>();
  let xp = 0;
  let lessonsStarted = 0;
  let lessonsDone = 0;
  let wordsUsed = 0;
  let wordsMastered = 0;
  let reviewsDone = 0;
  const due: DueWord[] = [];
  let nextDue: string | null = null;

  for (const [lessonId, p] of Object.entries(state.lessons)) {
    xp += lessonXp(p);
    const steps = STEP_IDS.filter((s) => p.steps[s]).length;
    if (steps > 0 || Object.keys(p.wordUses).length > 0) lessonsStarted++;
    if (steps === STEP_IDS.length) lessonsDone++;
    for (const [day, n] of Object.entries(p.dayXp)) if (n > 0) perDay.set(day, (perDay.get(day) ?? 0) + n);
    wordsUsed += Object.values(p.wordUses).filter((n) => n > 0).length;
    // Words used before reviews existed have no schedule yet: they are due now.
    for (const [word, uses] of Object.entries(p.wordUses)) {
      if (uses > 0 && !p.wordReview[word]) due.push({ lessonId, word, review: { box: 0, due: today, reps: 0, lapses: 0 } });
    }
    for (const [word, review] of Object.entries(p.wordReview)) {
      reviewsDone += review.reps;
      if (review.box >= MASTERED_BOX) wordsMastered++;
      if (review.due <= today) due.push({ lessonId, word, review });
      else if (nextDue === null || review.due < nextDue) nextDue = review.due;
    }
  }
  // Oldest due first; words forgotten before come first among equals.
  due.sort((a, b) => (a.review.due < b.review.due ? -1 : a.review.due > b.review.due ? 1 : b.review.lapses - a.review.lapses));

  const active = new Set(perDay.keys());
  const { days: streak, frozeOn } = streakLength(active, today);
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6);
    return { day, xp: perDay.get(day) ?? 0 };
  });

  return {
    xp,
    level: levelFor(xp),
    todayXp: perDay.get(today) ?? 0,
    streak,
    frozeOn,
    bestStreak: Math.max(streak, bestRun(active)),
    activeDays: active.size,
    lessonsStarted,
    lessonsDone,
    wordsUsed,
    wordsMastered,
    reviewsDone,
    due,
    nextDue: due.length ? null : nextDue,
    week,
  };
}

/** Longest run of consecutive active days ever (without freezes). */
function bestRun(active: ReadonlySet<string>): number {
  let best = 0;
  for (const day of active) {
    if (active.has(addDays(day, -1))) continue;
    let run = 1;
    while (active.has(addDays(day, run))) run++;
    best = Math.max(best, run);
  }
  return best;
}

export type Badge = { id: string; title: string; description: string; earned: boolean; progress: number; goal: number };

/** Badges reward real learning (words said aloud, days practised), not just opening the app. */
export function badges(s: PracticeStats): Badge[] {
  const make = (id: string, title: string, description: string, value: number, goal: number): Badge => ({
    id,
    title,
    description,
    earned: value >= goal,
    progress: Math.min(value, goal),
    goal,
  });
  return [
    make("first-lesson", "البداية", "أكمل درسك الأول بخطواته الست", s.lessonsDone, 1),
    make("words-25", "أول ٢٥ كلمة", "استعمل ٢٥ كلمة جديدة في كلامك", s.wordsUsed, 25),
    make("words-100", "مئة كلمة", "استعمل ١٠٠ كلمة جديدة في كلامك", s.wordsUsed, 100),
    make("streak-7", "أسبوع متواصل", "تدرّب ٧ أيام متتالية", s.bestStreak, 7),
    make("streak-30", "شهر من العادة", "تدرّب ٣٠ يومًا متتالية", s.bestStreak, 30),
    make("reviews-50", "ذاكرة قوية", "أنجز ٥٠ مراجعة للكلمات", s.reviewsDone, 50),
    make("mastered-20", "كلمات راسخة", "ثبّت ٢٠ كلمة حتى آخر مراجعة", s.wordsMastered, 20),
    make("lessons-20", "كتابان", "أكمل ٢٠ درسًا", s.lessonsDone, 20),
  ];
}
