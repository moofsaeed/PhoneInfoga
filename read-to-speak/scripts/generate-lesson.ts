/**
 * Generate a new lesson with the configured AI provider.
 *
 *   npm run lesson:new -- --level B1 --book 1 --title "At the Doctor's" [--topic "notes"] [--order 2] [--id custom-id] [--force]
 *
 * Steps: ask the AI for a lesson (JSON, validated with zod) → check every target word
 * appears in the passage (retrying with feedback if not) → write content/lessons/<id>.json
 * → re-validate all lessons and regenerate the lessons index.
 *
 * Run through `npm run lesson:new` so the `react-server` condition lets this script import
 * the app's server-only AI module, and so .env.local is loaded.
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { defaultLessonId, generateLesson, nextOrder } from "../src/lib/lesson-generator";
import { LESSON_ID_PATTERN, LEVELS, LevelSchema } from "../src/lib/lesson-schema";
import { LESSONS_DIR, loadAllLessons, writeLessonIndex } from "./lib/lesson-files";

function usage(message?: string): never {
  if (message) console.error(`Error: ${message}\n`);
  console.error(
    'Usage: npm run lesson:new -- --level <Pre-A1|A1|A2|B1|B1+|B2|B2+|C1> --book <1|2> --title "Title" [--topic "notes"] [--order N] [--id slug] [--force]',
  );
  process.exit(1);
}

function loadEnv() {
  for (const name of [".env.local", ".env"]) {
    const full = path.resolve(process.cwd(), name);
    if (fs.existsSync(full)) process.loadEnvFile(full);
  }
}

async function main() {
  loadEnv();
  const { values } = parseArgs({
    options: {
      level: { type: "string" },
      book: { type: "string" },
      title: { type: "string" },
      topic: { type: "string" },
      order: { type: "string" },
      id: { type: "string" },
      force: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) usage();

  const level = LevelSchema.safeParse(LEVELS.find((l) => l.toLowerCase() === values.level?.trim().toLowerCase()) ?? values.level);
  if (!level.success) usage(`--level must be one of ${LEVELS.join(", ")}`);
  const book = Number(values.book ?? "1");
  if (book !== 1 && book !== 2) usage("--book must be 1 or 2");
  const title = values.title?.trim();
  if (!title) usage("--title is required");

  const existing = loadAllLessons();
  const sameBook = existing.filter((l) => l.level === level.data && l.book === book);
  const order = values.order ? Number(values.order) : nextOrder(existing, level.data, book);
  if (!Number.isInteger(order) || order < 1 || order > 99) usage("--order must be an integer from 1 to 99");

  const id = values.id ?? defaultLessonId(level.data, title);
  if (!LESSON_ID_PATTERN.test(id)) usage(`invalid id "${id}" (lowercase letters, digits and dashes)`);
  // --force only replaces the lesson with this id. Two lessons in one slot break the build,
  // so a slot held by another lesson is refused before any AI call is paid for.
  const holder = sameBook.find((l) => l.order === order);
  if (holder && holder.id !== id) {
    usage(`level ${level.data} book ${book} order ${order} is already "${holder.id}" (choose another --order, or pass --id ${holder.id} --force to replace it)`);
  }
  const file = path.join(LESSONS_DIR, `${id}.json`);
  if (fs.existsSync(file) && !values.force) usage(`${path.relative(process.cwd(), file)} already exists (use --force to overwrite)`);

  const avoidWords = [...new Set(existing.filter((l) => l.id !== id).flatMap((l) => l.words.map((w) => w.word)))];
  const lesson = await generateLesson({
    id,
    level: level.data,
    book,
    order,
    title,
    topic: values.topic,
    avoidWords,
    onProgress: (m) => (m.startsWith("  ") ? console.warn(m) : console.log(m)),
  });
  fs.writeFileSync(file, JSON.stringify(lesson, null, 2) + "\n");
  writeLessonIndex(loadAllLessons());
  console.log(`✓ Wrote ${path.relative(process.cwd(), file)} and regenerated the lessons index.`);
  console.log(`  Target words: ${lesson.words.map((w) => w.word).join(", ")}`);
  console.log(`  Review the passage and Arabic meanings, then open /lesson/${id}`);
}

main().catch((e) => {
  console.error(`✗ ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
