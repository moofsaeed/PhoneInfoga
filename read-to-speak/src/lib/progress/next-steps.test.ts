import assert from "node:assert/strict";
import { test } from "node:test";
import { pickContinue, readyBookTests, recommendations, type LessonRef } from "./next-steps";
import { computeStats } from "./practice";
import type { LessonProgress, ProgressState } from "./store";

const L = (level: LessonRef["level"], book: 1 | 2, order: number): LessonRef => ({ id: `${level}-${book}-${order}`, titleAr: "", title: "", level, book, order });
const lessons: LessonRef[] = [L("A1", 1, 2), L("A1", 1, 1), L("Pre-A1", 1, 1), L("Pre-A1", 1, 2)];
const all = { listen: true, shadow: true, read: true, words: true, speak: true, chat: true };
const lp = (steps: Partial<typeof all>, updatedAt: number) => ({ steps, currentStep: 0, words: {}, updatedAt }) as unknown as LessonProgress;
const state = (lessons: Record<string, LessonProgress>) => ({ lessons }) as unknown as ProgressState;

test("a new learner starts at the first lesson, or at the suggested level", () => {
  assert.equal(pickContinue(state({}), lessons)?.lesson.id, "Pre-A1-1-1");
  const s = pickContinue(state({}), lessons, "A1");
  assert.equal(s?.lesson.id, "A1-1-1");
  assert.equal(s?.kind, "start");
  assert.equal(s?.minutesLeft, 30);
});

test("an unfinished lesson is resumed, with the time left", () => {
  const p = pickContinue(state({ "Pre-A1-1-2": lp({ listen: true, shadow: true }, 5), "Pre-A1-1-1": lp(all, 9) }), lessons);
  assert.equal(p?.lesson.id, "Pre-A1-1-2");
  assert.equal(p?.kind, "resume");
  assert.equal(p?.stepsDone, 2);
  assert.equal(p?.minutesLeft, 20);
});

test("after a finished lesson comes the next one in course order", () => {
  const p = pickContinue(state({ "Pre-A1-1-2": lp(all, 9) }), lessons);
  assert.equal(p?.lesson.id, "A1-1-1");
  assert.equal(p?.kind, "next");
});

test("a book is ready for its test once all its lessons are done and the test is not passed", () => {
  const st = state({ "Pre-A1-1-1": lp(all, 1), "Pre-A1-1-2": lp(all, 2) });
  assert.deepEqual(readyBookTests(st, lessons, {}), [{ level: "Pre-A1", book: 1 }]);
  assert.deepEqual(readyBookTests(st, lessons, { "Pre-A1-1": { best: 90, attempts: 1, passedAt: "2026-01-01", last: 90 } } as never), []);
});

test("recommendations put due reviews first and offer placement to beginners", () => {
  const stats = computeStats(state({}), "2026-01-10");
  const recs = recommendations({ stats, ready: [], hasPlacement: false, testHref: () => "/t" });
  assert.deepEqual(recs.map((r) => r.id), ["placement"]);
  const recs2 = recommendations({ stats: { ...stats, due: [{ lessonId: "x", word: "y", review: { box: 0, due: "", reps: 0, lapses: 0 } }] }, ready: [{ level: "A1", book: 2 }], hasPlacement: true, testHref: () => "/t" });
  assert.deepEqual(recs2.map((r) => r.id), ["review", "test-A1-2"]);
});
