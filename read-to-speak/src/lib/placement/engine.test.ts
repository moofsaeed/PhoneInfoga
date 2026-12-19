import assert from "node:assert/strict";
import { test } from "node:test";
import { LEVELS, type Level } from "../lesson-schema";
import { BANK } from "./bank";
import { BLOCK_SIZE, nextStep, parseResult, passed, pickBlock, replacementFor, type BlockResult } from "./engine";
import { SELF_ASSESSMENT } from "./levels";

/** Simulates a learner who masters every level up to and including `top` (null: none). */
function run(start: Level, top: Level | null) {
  const results: BlockResult[] = [];
  for (let guard = 0; guard < 20; guard++) {
    const step = nextStep(start, results);
    if (step.done) return { step, blocks: results.length };
    const ok = top !== null && LEVELS.indexOf(step.level) <= LEVELS.indexOf(top);
    results.push({ level: step.level, correct: ok ? 5 : 2, total: 5 });
  }
  throw new Error("the test never ended");
}

test("pass mark is 4 of 5", () => {
  assert.equal(passed({ level: "A1", correct: 4, total: 5 }), true);
  assert.equal(passed({ level: "A1", correct: 3, total: 5 }), false);
  assert.equal(passed({ level: "A1", correct: 4, total: 4 }), true);
  assert.equal(passed({ level: "A1", correct: 0, total: 0 }), false);
});

test("recommends the first level the learner has not mastered, from any start", () => {
  for (const start of LEVELS) {
    for (const top of [null, ...LEVELS] as const) {
      const { step } = run(start, top);
      assert.equal(step.done, true);
      if (!step.done) continue;
      if (top === null) assert.equal(step.level, "Pre-A1", `start ${start}, masters nothing`);
      else if (top === "C1") {
        assert.equal(step.level, "C1");
        assert.equal(step.mastered, true);
      } else assert.equal(step.level, LEVELS[LEVELS.indexOf(top) + 1], `start ${start}, masters up to ${top}`);
    }
  }
});

test("never needs more than one block per level, and starting near the level is short", () => {
  for (const start of LEVELS) for (const top of [null, ...LEVELS] as const) assert.ok(run(start, top).blocks <= LEVELS.length);
  assert.equal(run("A2", "A2").blocks, 2); // passes A2, fails B1
  assert.equal(run("B1", "A2").blocks, 2); // fails B1, passes A2
});

test("the bank has enough valid items for every level", () => {
  const ids = new Set<string>();
  for (const it of BANK) {
    assert.ok(!ids.has(it.id), `duplicate id ${it.id}`);
    ids.add(it.id);
    assert.ok(it.options.includes(it.answer), `${it.id}: answer is not an option`);
    assert.equal(new Set(it.options).size, it.options.length, `${it.id}: repeated option`);
    assert.ok(it.options.length >= 3 && it.options.length <= 4, `${it.id}: needs 3-4 options`);
    if (it.skill === "listening") assert.ok(it.audio?.trim(), `${it.id}: listening item without audio`);
    if (it.skill === "reading") assert.ok(it.passage?.trim(), `${it.id}: reading item without passage`);
  }
  for (const level of LEVELS) {
    const items = BANK.filter((it) => it.level === level);
    assert.ok(items.filter((it) => it.skill !== "listening").length >= BLOCK_SIZE + 1, `${level}: too few written items`);
    assert.ok(items.filter((it) => it.skill === "listening").length >= 2, `${level}: too few listening items`);
  }
});

test("a block has one listening item when the browser can speak, none otherwise", () => {
  for (const level of LEVELS) {
    const withAudio = pickBlock(level, { canListen: true });
    assert.equal(withAudio.length, BLOCK_SIZE);
    assert.equal(withAudio.filter((it) => it.skill === "listening").length, 1);
    assert.ok(withAudio.every((it) => it.level === level));
    assert.deepEqual([...withAudio[0].shuffled].sort(), [...withAudio[0].options].sort());

    const silent = pickBlock(level, { canListen: false });
    assert.equal(silent.length, BLOCK_SIZE);
    assert.equal(silent.filter((it) => it.skill === "listening").length, 0);

    const listening = withAudio.find((it) => it.skill === "listening")!;
    const swap = replacementFor(listening, withAudio);
    assert.ok(swap && swap.skill !== "listening" && swap.level === level && !withAudio.some((b) => b.id === swap.id));
  }
});

test("self-assessment starts are real levels", () => {
  for (const s of SELF_ASSESSMENT) assert.ok(LEVELS.includes(s.start));
});

test("parseResult accepts a saved result and rejects junk", () => {
  const good = { level: "B1", mastered: false, at: "2026-12-20", results: [{ level: "B1", correct: 2, total: 5 }] };
  assert.deepEqual(parseResult(JSON.stringify(good)), good);
  assert.equal(parseResult(null), null);
  assert.equal(parseResult("not json"), null);
  assert.equal(parseResult(JSON.stringify({ ...good, level: "Z9" })), null);
  assert.deepEqual(parseResult(JSON.stringify({ ...good, results: [{ level: "B1", correct: 9, total: 5 }] }))?.results, []);
});
