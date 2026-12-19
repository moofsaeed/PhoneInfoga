/**
 * Checks the lessons in content/lessons/ against the plan in content/curriculum.md.
 *
 * Errors (exit code 1):
 * - a lesson whose title or target words differ from its row in the plan, or that has no row;
 * - a target word, or one of its forms, that is also a target in another lesson.
 *
 * Warnings:
 * - passages whose length is far outside the level's guide (LEVEL_GUIDE in src/lib/ai/prompts.ts).
 *
 * At the end it prints a progress table: level, book, lessons written, lessons still missing.
 * Usage: npm run curriculum:check
 */
import fs from "node:fs";
import path from "node:path";
import { LEVELS, type Lesson, type Level } from "../src/lib/lesson-schema";
import { LEVEL_GUIDE } from "../src/lib/ai/prompts";
import { formsOf } from "../src/lib/words";
import { ROOT, loadAllLessons } from "./lib/lesson-files";

interface PlanRow {
  level: Level;
  book: 1 | 2;
  order: number;
  title: string;
  words: string[];
}

const CURRICULUM = path.join(ROOT, "content", "curriculum.md");

function readPlan(): PlanRow[] {
  const rows: PlanRow[] = [];
  let level: Level | null = null;
  let book: 1 | 2 | null = null;
  for (const line of fs.readFileSync(CURRICULUM, "utf8").split("\n")) {
    const heading = line.match(/^## (Pre-A1|A1|A2|B1\+|B1|B2\+|B2|C1):.*\(Book ([12])/);
    if (heading) {
      level = heading[1] as Level;
      book = Number(heading[2]) as 1 | 2;
      continue;
    }
    const cells = line.split("|").map((c) => c.trim());
    // | # | Title | العنوان | Topic | Grammar | Target words |
    if (level && book && cells.length >= 8 && /^\d+$/.test(cells[1])) {
      rows.push({
        level,
        book,
        order: Number(cells[1]),
        title: cells[2],
        words: cells[6].split(",").map((w) => w.trim()).filter(Boolean),
      });
    }
  }
  return rows;
}

const key = (level: string, book: number, order: number) => `${level}/${book}/${order}`;
const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

function main() {
  const plan = readPlan();
  const lessons = loadAllLessons();
  const errors: string[] = [];
  const warnings: string[] = [];

  const planned = new Map(plan.map((r) => [key(r.level, r.book, r.order), r]));

  // 1. Every lesson matches its row in the plan.
  for (const l of lessons) {
    const row = planned.get(key(l.level, l.book, l.order));
    if (!row) {
      errors.push(`${l.id}: no row in curriculum.md for ${l.level} book ${l.book} lesson ${l.order}`);
      continue;
    }
    if (row.title !== l.title) errors.push(`${l.id}: title "${l.title}" differs from the plan ("${row.title}")`);
    const got = l.words.map((w) => w.word.toLowerCase()).sort().join(", ");
    const want = row.words.map((w) => w.toLowerCase()).sort().join(", ");
    if (got !== want) errors.push(`${l.id}: target words [${got}] differ from the plan [${want}]`);

    const [min, max] = LEVEL_GUIDE[l.level].words;
    const n = wordCount(l.text);
    if (n < min * 0.85 || n > max * 1.15) warnings.push(`${l.id}: ${n} words (guide for ${l.level}: ${min}-${max})`);
  }

  // 2. No target word repeats across the series (in the plan or in the lessons).
  const owner = new Map<string, string>();
  const claim = (form: string, who: string) => {
    const k = form.toLowerCase();
    const prev = owner.get(k);
    if (prev && prev !== who) errors.push(`"${form}" is a target in both ${prev} and ${who}`);
    else owner.set(k, who);
  };
  for (const r of plan) for (const w of r.words) claim(w, `plan ${key(r.level, r.book, r.order)}`);
  owner.clear();
  for (const l of lessons) for (const w of l.words) for (const f of formsOf(w)) claim(f, l.id);

  // 2b. Quiz answers must not be guessable from their position: the lesson quiz shows options in file order.
  const positions = new Map<number, number>();
  let questions = 0;
  for (const l of lessons) {
    const used = new Set(l.quiz.map((q) => q.options.indexOf(q.answer)));
    if (l.quiz.length > 2 && used.size === 1) errors.push(`${l.id}: every quiz answer is option ${[...used][0] + 1}; vary the positions`);
    for (const q of l.quiz) {
      const p = q.options.indexOf(q.answer);
      positions.set(p, (positions.get(p) ?? 0) + 1);
      questions++;
    }
  }
  for (const [p, n] of positions) {
    if (n / questions > 0.45) errors.push(`quiz answer is option ${p + 1} in ${n} of ${questions} questions; spread the positions`);
  }

  // 2c. Nor from its length: an answer far longer than the other options gives itself away.
  let longest = 0;
  for (const l of lessons) {
    for (const q of l.quiz) {
      const others = q.options.filter((o) => o !== q.answer).map((o) => o.length);
      const mean = others.reduce((a, b) => a + b, 0) / Math.max(others.length, 1);
      if (others.every((n) => n < q.answer.length) && q.answer.length > 1.4 * mean) longest++;
    }
  }
  if (longest / questions > 0.1) {
    errors.push(`in ${longest} of ${questions} questions the answer is clearly the longest option; write distractors of similar length`);
  }

  // 3. Progress table.
  const written = new Set(lessons.map((l: Lesson) => key(l.level, l.book, l.order)));
  console.log("| Level | Book | Written | Missing |");
  console.log("|---|---|---|---|");
  let total = 0;
  for (const level of LEVELS) {
    for (const book of [1, 2] as const) {
      const rows = plan.filter((r) => r.level === level && r.book === book);
      const done = rows.filter((r) => written.has(key(r.level, r.book, r.order)));
      total += done.length;
      const missing = rows.filter((r) => !written.has(key(r.level, r.book, r.order))).map((r) => r.order);
      console.log(`| ${level} | ${book} | ${done.length}/${rows.length} | ${missing.length ? missing.join(", ") : "-"} |`);
    }
  }
  console.log(`\n${total}/${plan.length} lessons written.`);

  if (warnings.length) console.log(`\nWarnings:\n  - ${warnings.join("\n  - ")}`);
  if (errors.length) {
    console.error(`\nErrors:\n  - ${errors.join("\n  - ")}`);
    process.exit(1);
  }
  console.log("✓ Plan and lessons agree; no target word repeats.");
}

try {
  main();
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
