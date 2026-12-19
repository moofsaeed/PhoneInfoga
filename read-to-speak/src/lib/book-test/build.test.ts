import assert from "node:assert/strict";
import { test } from "node:test";
import { loadAllLessons } from "../../../scripts/lib/lesson-files";
import { LEVELS } from "../lesson-schema";
import { KIND_COUNTS, KINDS, PASS_PERCENT, buildBookTest, isCorrect, parseRecords, recordAttempt, scoreTest, withoutAudio, type TestLesson } from "./build";

const lessons = loadAllLessons();
const books = LEVELS.flatMap((level) =>
  ([1, 2] as const).map((book) => ({
    level,
    book,
    lessons: lessons.filter((l) => l.level === level && l.book === book) as TestLesson[],
  })),
);

/** A tiny seeded generator, so a failure can be reproduced. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test("every one of the 16 books builds a full, valid test", () => {
  assert.equal(books.length, 16);
  for (const { level, book, lessons: ls } of books) {
    assert.equal(ls.length, 10, `${level} book ${book}`);
    for (let seed = 1; seed <= 40; seed++) {
      for (const canListen of [true, false]) {
        const items = buildBookTest(ls, { canListen, rng: seeded(seed) });
        const where = `${level} book ${book}, seed ${seed}, listen ${canListen}`;
        assert.equal(items.length, 20, where);
        const count = (k: string) => items.filter((it) => it.kind === k).length;
        assert.equal(count("listen"), canListen ? KIND_COUNTS.listen : 0, where);
        assert.equal(count("gap"), KIND_COUNTS.gap + (canListen ? 0 : KIND_COUNTS.listen), where);
        assert.equal(count("recall"), KIND_COUNTS.recall, where);
        assert.equal(count("comprehension"), KIND_COUNTS.comprehension, where);
        // Sections come in a fixed order.
        assert.deepEqual(
          [...new Set(items.map((it) => it.kind))],
          KINDS.filter((k) => count(k) > 0),
          where,
        );
        assert.equal(new Set(items.map((it) => it.id)).size, items.length, `${where}: repeated question`);
        const ids = new Set(ls.map((l) => l.id));
        for (const l of ls) assert.ok(items.some((it) => it.lessonId === l.id), `${where}: lesson ${l.id} has no question`);
        for (const it of items) {
          assert.ok(ids.has(it.lessonId), where);
          if (it.kind === "recall") {
            assert.equal(it.options, undefined);
            assert.ok(isCorrect(it, it.answer), `${where}: recall answer not accepted`);
          } else {
            assert.ok(it.options && it.options.includes(it.answer), `${where}: ${it.id} answer missing`);
            assert.equal(new Set(it.options).size, it.options.length, `${where}: ${it.id} repeated option`);
            assert.ok(it.options.length >= 3, `${where}: ${it.id} too few options`);
          }
          if (it.kind === "gap") assert.ok(it.prompt.includes("_____") && !it.prompt.toLowerCase().includes(` ${it.answer.toLowerCase()} `), `${where}: ${it.prompt}`);
          if (it.kind === "listen") assert.ok(it.audio, where);
        }
      }
    }
  }
});

test("scoring counts kinds, lessons and the pass mark", () => {
  const ls = books[4].lessons; // A2 book 1
  const items = buildBookTest(ls, { canListen: true, rng: seeded(7) });
  const all = scoreTest(
    items,
    items.map((it) => it.answer),
  );
  assert.equal(all.percent, 100);
  assert.equal(all.passed, true);
  assert.deepEqual(all.weakLessons, []);

  const none = scoreTest(items, items.map(() => null));
  assert.equal(none.percent, 0);
  assert.equal(none.passed, false);
  assert.equal(
    none.weakLessons.reduce((n, w) => n + w.wrong, 0),
    20,
  );

  // 14 of 20 = 70% passes; 13 does not.
  const answers = items.map((it, i) => (i < 14 ? it.answer : "wrong"));
  assert.equal(scoreTest(items, answers).percent, PASS_PERCENT);
  assert.equal(scoreTest(items, answers).passed, true);
  assert.equal(scoreTest(items, answers.map((a, i) => (i === 0 ? "wrong" : a))).passed, false);
});

test("recall accepts the base word or a form, in any case, inside a sentence", () => {
  const item = { id: "r", kind: "recall" as const, lessonId: "x", prompt: "تأخير", answer: "delay", accept: { word: "delay", forms: ["delays", "delayed"] } };
  assert.ok(isCorrect(item, "Delay"));
  assert.ok(isCorrect(item, "the flight was delayed"));
  assert.ok(!isCorrect(item, "late"));
  assert.ok(!isCorrect(item, ""));
  assert.ok(!isCorrect(item, null));
});

test("saved results keep the best score and the first pass", () => {
  let r = recordAttempt({}, "A2-1", 55, "2026-12-01");
  assert.deepEqual(r["A2-1"], { best: 55, last: 55, attempts: 1, at: "2026-12-01" });
  r = recordAttempt(r, "A2-1", 80, "2026-12-03");
  r = recordAttempt(r, "A2-1", 60, "2026-12-05");
  assert.deepEqual(r["A2-1"], { best: 80, last: 60, attempts: 3, at: "2026-12-05", passedAt: "2026-12-03" });
  assert.deepEqual(parseRecords(JSON.stringify(r)), r);
  assert.deepEqual(parseRecords(JSON.stringify({ "Z9-1": r["A2-1"], "B1+-2": { best: 500 } })), {});
  assert.deepEqual(parseRecords("nope"), {});
});

test("without audio, the remaining listening questions become gap questions with the same answer", () => {
  for (const { lessons: ls } of books) {
    const items = buildBookTest(ls, { canListen: true, rng: seeded(7) });
    const first = items.findIndex((it) => it.kind === "listen");
    assert.ok(first >= 0);
    const swapped = withoutAudio(items, first);
    assert.equal(swapped.length, items.length);
    swapped.forEach((it, i) => {
      if (i < first) return assert.deepEqual(it, items[i]);
      assert.notEqual(it.kind, "listen");
      assert.equal(it.answer, items[i].answer);
      if (items[i].kind === "listen") {
        assert.equal(it.kind, "gap");
        assert.ok(it.prompt.includes("_____"));
        assert.equal(it.audio, undefined);
      }
    });
    assert.equal(new Set(swapped.map((it) => it.id)).size, swapped.length);
  }
});
