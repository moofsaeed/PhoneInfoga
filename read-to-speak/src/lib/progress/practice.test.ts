import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeLesson } from "./merge";
import { addDays, applyPractice, badges, computeStats, levelFor, reviewWord, streakLength, XP } from "./practice";
import { EMPTY_LESSON, type LessonProgress } from "./store";

const lesson = (p: Partial<LessonProgress>): LessonProgress => ({ ...EMPTY_LESSON, ...p });
const T = "2026-12-19";

test("addDays crosses months and years", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});

test("a word used in speech for the first time is due for review tomorrow", () => {
  const next = applyPractice(EMPTY_LESSON, lesson({ wordUses: { calm: 1 } }), T);
  assert.deepEqual(next.wordReview.calm, { box: 0, due: "2026-12-20", reps: 0, lapses: 0 });
  assert.equal(next.dayXp[T], XP.square);
});

test("points taken back the same day lower today's total (no farming by tapping)", () => {
  const one = applyPractice(EMPTY_LESSON, lesson({ wordUses: { calm: 1 } }), T);
  const zero = applyPractice(one, { ...one, wordUses: { calm: 0 } }, T);
  assert.equal(zero.dayXp[T], 0);
  const again = applyPractice(zero, { ...zero, wordUses: { calm: 1 } }, T);
  assert.equal(again.dayXp[T], XP.square);
});

test("review moves a remembered word up the intervals, and a forgotten one back to tomorrow", () => {
  let r = { box: 0, due: T, reps: 0, lapses: 0 };
  r = reviewWord(r, true, T);
  assert.deepEqual(r, { box: 1, due: addDays(T, 3), reps: 1, lapses: 0 });
  r = reviewWord(r, true, T);
  assert.equal(r.due, addDays(T, 7));
  r = reviewWord(r, false, T);
  assert.deepEqual(r, { box: 0, due: addDays(T, 1), reps: 3, lapses: 1 });
});

test("streak counts back from today, or from yesterday when today has no activity yet", () => {
  const days = new Set([T, addDays(T, -1), addDays(T, -2)]);
  assert.equal(streakLength(days, T).days, 3);
  assert.equal(streakLength(days, addDays(T, 1)).days, 3);
  assert.equal(streakLength(days, addDays(T, 3)).days, 0);
});

test("one missed day a week is forgiven, two in a row are not", () => {
  const oneGap = new Set([T, addDays(T, -2), addDays(T, -3)]);
  assert.deepEqual(streakLength(oneGap, T), { days: 3, frozeOn: addDays(T, -1) });
  const twoGaps = new Set([T, addDays(T, -2), addDays(T, -4)]);
  assert.equal(streakLength(twoGaps, T).days, 2);
  const longGap = new Set([T, addDays(T, -3)]);
  assert.equal(streakLength(longGap, T).days, 1);
});

test("levels start at 0, 50, 150, 300 points", () => {
  assert.deepEqual(levelFor(0), { level: 1, from: 0, to: 50 });
  assert.deepEqual(levelFor(49), { level: 1, from: 0, to: 50 });
  assert.deepEqual(levelFor(50), { level: 2, from: 50, to: 150 });
  assert.equal(levelFor(300).level, 4);
});

test("computeStats sums points and days across lessons and lists due words", () => {
  const state = {
    version: 1 as const,
    lessons: {
      a: lesson({
        steps: { listen: true, shadow: true, read: true, words: true, speak: true, chat: true },
        wordUses: { calm: 5 },
        wordReview: { calm: { box: 0, due: T, reps: 0, lapses: 0 } },
        dayXp: { [T]: 30, [addDays(T, -1)]: 10 },
      }),
      b: lesson({ wordReview: { polite: { box: 2, due: addDays(T, 4), reps: 2, lapses: 0 } }, dayXp: { [T]: 15 } }),
    },
  };
  const s = computeStats(state, T);
  assert.equal(s.xp, 6 * XP.step + 5 * XP.square + XP.lessonDone + 2 * XP.review);
  assert.equal(s.todayXp, 45);
  assert.equal(s.streak, 2);
  assert.equal(s.lessonsDone, 1);
  assert.equal(s.wordsUsed, 1);
  assert.deepEqual(
    s.due.map((d) => d.word),
    ["calm"],
  );
  assert.equal(s.nextDue, null);
  assert.equal(s.week.at(-1)?.xp, 45);
  assert.equal(badges(s).find((b) => b.id === "first-lesson")?.earned, true);
});

test("merge keeps the more-reviewed copy of a word and the higher points per day", () => {
  const a = lesson({ wordReview: { calm: { box: 2, due: "2026-12-25", reps: 2, lapses: 0 } }, dayXp: { [T]: 10 }, updatedAt: 5 });
  const b = lesson({ wordReview: { calm: { box: 0, due: "2026-12-20", reps: 3, lapses: 1 } }, dayXp: { [T]: 25, "2026-12-18": 5 }, updatedAt: 1 });
  const m = mergeLesson(a, b);
  assert.equal(m.wordReview.calm.reps, 3);
  assert.deepEqual(m.dayXp, { [T]: 25, "2026-12-18": 5 });
});

test("words used before reviews existed are due now", () => {
  const s = computeStats({ version: 1, lessons: { a: lesson({ wordUses: { calm: 2, polite: 0 } }) } }, T);
  assert.deepEqual(
    s.due.map((d) => d.word),
    ["calm"],
  );
});
