import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeLesson, mergeStates, reconcileWithAccount, sameLesson } from "./merge";
import { EMPTY_LESSON, type LessonProgress } from "./store";

const lesson = (p: Partial<LessonProgress>): LessonProgress => ({ ...EMPTY_LESSON, ...p });

test("takes the higher square count per word, capped at 5", () => {
  const a = lesson({ wordUses: { calm: 2, borrow: 5 }, updatedAt: 10 });
  const b = lesson({ wordUses: { calm: 4, polite: 1, borrow: 3 }, updatedAt: 5 });
  assert.deepEqual(mergeLesson(a, b).wordUses, { calm: 4, borrow: 5, polite: 1 });
});

test("unions finished steps and shadowed sentences", () => {
  const a = lesson({ steps: { listen: true, read: false }, shadowDone: [0, 2], updatedAt: 1 });
  const b = lesson({ steps: { read: true, speak: true }, shadowDone: [2, 1], updatedAt: 2 });
  const m = mergeLesson(a, b);
  assert.deepEqual(m.steps, { listen: true, read: true, speak: true });
  assert.deepEqual(m.shadowDone, [0, 1, 2]);
});

test("keeps the newer chat, current step and quiz answers", () => {
  const older = lesson({ chat: [{ role: "user", content: "old" }], currentStep: 1, quizAnswers: { "0": "a", "1": "b" }, updatedAt: 100 });
  const newer = lesson({ chat: [{ role: "user", content: "new" }], currentStep: 4, quizAnswers: { "1": "c" }, updatedAt: 200 });
  for (const m of [mergeLesson(older, newer), mergeLesson(newer, older)]) {
    assert.deepEqual(m.chat, [{ role: "user", content: "new" }]);
    assert.equal(m.currentStep, 4);
    assert.deepEqual(m.quizAnswers, { "0": "a", "1": "c" });
    assert.equal(m.updatedAt, 200);
  }
});

test("merges whole states lesson by lesson", () => {
  const local = { version: 1 as const, lessons: { a: lesson({ steps: { listen: true }, updatedAt: 3 }), b: lesson({ updatedAt: 1 }) } };
  const remote = { version: 1 as const, lessons: { a: lesson({ steps: { read: true }, updatedAt: 2 }), c: lesson({ updatedAt: 9 }) } };
  const m = mergeStates(remote, local);
  assert.deepEqual(Object.keys(m.lessons).sort(), ["a", "b", "c"]);
  assert.deepEqual(m.lessons.a.steps, { listen: true, read: true });
  assert.equal(m.lessons.a.updatedAt, 3);
});

test("compares lessons regardless of key order", () => {
  const a = lesson({ wordUses: { x: 1, y: 2 }, updatedAt: 5 });
  const b = { ...a, wordUses: { y: 2, x: 1 } };
  assert.ok(sameLesson(a, b));
  assert.ok(!sameLesson(a, { ...a, updatedAt: 6 }));
});

test("after loading the account, a lesson reset elsewhere is not brought back from the cache", () => {
  const remote = { version: 1 as const, lessons: { a: lesson({ steps: { listen: true }, updatedAt: 5 }) } };
  const cached = {
    version: 1 as const,
    lessons: {
      a: lesson({ steps: { listen: true }, updatedAt: 5 }),
      gone: lesson({ steps: { read: true }, updatedAt: 4 }), // reset on another device
      mine: lesson({ steps: { speak: true }, updatedAt: 6 }), // changed here, not uploaded
    },
  };
  const m = reconcileWithAccount(remote, cached, ["mine"], []);
  assert.deepEqual(Object.keys(m.lessons).sort(), ["a", "mine"]);
});

test("after loading the account, unsent changes are merged and unsent resets stay gone", () => {
  const remote = {
    version: 1 as const,
    lessons: { a: lesson({ steps: { read: true }, updatedAt: 3 }), b: lesson({ steps: { listen: true }, updatedAt: 3 }) },
  };
  const local = { version: 1 as const, lessons: { a: lesson({ steps: { listen: true }, updatedAt: 7 }) } };
  const m = reconcileWithAccount(remote, local, ["a"], ["b"]);
  assert.deepEqual(Object.keys(m.lessons), ["a"]);
  assert.deepEqual(m.lessons.a.steps, { read: true, listen: true });
  assert.equal(m.lessons.a.updatedAt, 7);
});
