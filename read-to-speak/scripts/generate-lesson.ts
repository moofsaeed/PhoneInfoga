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
import { generateJSON, getProviderInfo, AIError } from "../src/lib/ai";
import { lessonGenerationSystemPrompt, lessonGenerationUserPrompt } from "../src/lib/ai/prompts";
import { LESSON_ID_PATTERN, LessonBodySchema, LessonSchema, LevelSchema, type Lesson } from "../src/lib/lesson-schema";
import { findMissingWords } from "../src/lib/words";
import { LESSONS_DIR, loadAllLessons, writeLessonIndex } from "./lib/lesson-files";

function usage(message?: string): never {
  if (message) console.error(`Error: ${message}\n`);
  console.error(
    'Usage: npm run lesson:new -- --level <A2|B1|B1+|B2|B2+|C1> --book <1|2> --title "Title" [--topic "notes"] [--order N] [--id slug] [--force]',
  );
  process.exit(1);
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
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

  const level = LevelSchema.safeParse(values.level?.toUpperCase());
  if (!level.success) usage("--level must be one of A2, B1, B1+, B2, B2+, C1");
  const book = Number(values.book ?? "1");
  if (book !== 1 && book !== 2) usage("--book must be 1 or 2");
  const title = values.title?.trim();
  if (!title) usage("--title is required");

  const existing = loadAllLessons();
  const sameBook = existing.filter((l) => l.level === level.data && l.book === book);
  const order = values.order ? Number(values.order) : Math.max(0, ...sameBook.map((l) => l.order)) + 1;
  if (!Number.isInteger(order) || order < 1 || order > 99) usage("--order must be an integer from 1 to 99");
  if (sameBook.some((l) => l.order === order) && !values.force) usage(`level ${level.data} book ${book} already has a lesson with order ${order} (use --order or --force)`);

  const id = values.id ?? `${slugify(level.data.replace("+", "-plus"))}-${slugify(title)}`;
  if (!LESSON_ID_PATTERN.test(id)) usage(`invalid id "${id}" (lowercase letters, digits and dashes)`);
  const file = path.join(LESSONS_DIR, `${id}.json`);
  if (fs.existsSync(file) && !values.force) usage(`${path.relative(process.cwd(), file)} already exists (use --force to overwrite)`);

  const avoidWords = [...new Set(existing.filter((l) => l.id !== id).flatMap((l) => l.words.map((w) => w.word)))];
  const { provider, model } = getProviderInfo();
  console.log(`Generating ${level.data} book ${book} lesson ${order}: "${title}" with ${provider} (${model})…`);

  let feedback: string | undefined;
  for (let attempt = 1; attempt <= 3; attempt++) {
    let body;
    try {
      body = await generateJSON({
        system: lessonGenerationSystemPrompt(),
        messages: [{ role: "user", content: lessonGenerationUserPrompt({ level: level.data, title, topic: values.topic, avoidWords, feedback }) }],
        schema: LessonBodySchema,
        schemaName: "lesson",
        maxTokens: 8000,
        timeoutMs: 240_000,
      });
    } catch (e) {
      if (e instanceof AIError && e.kind === "invalid_output" && attempt < 3) {
        console.warn(`  attempt ${attempt}: ${e.message} Retrying…`);
        feedback = "Your output did not match the required JSON format and field limits. Follow every requirement exactly.";
        continue;
      }
      throw e;
    }

    const missing = findMissingWords(body.text, body.words);
    const lesson: Lesson = { id, level: level.data, book: book as 1 | 2, order, ...body };
    const checked = LessonSchema.safeParse(lesson);
    if (missing.length === 0 && checked.success) {
      fs.writeFileSync(file, JSON.stringify(checked.data, null, 2) + "\n");
      writeLessonIndex(loadAllLessons());
      console.log(`✓ Wrote ${path.relative(process.cwd(), file)} and regenerated the lessons index.`);
      console.log(`  Target words: ${checked.data.words.map((w) => w.word).join(", ")}`);
      console.log(`  Review the passage and Arabic meanings, then open /lesson/${id}`);
      return;
    }

    const problems = [
      ...missing.map((w) => `- The target word "${w}" does not appear in the passage (as the base form or a listed form).`),
      ...(checked.success ? [] : checked.error.issues.filter((i) => !String(i.message).includes("does not appear")).map((i) => `- ${i.path.join(".")}: ${i.message}`)),
    ];
    feedback = problems.join("\n");
    console.warn(`  attempt ${attempt} rejected:\n${feedback}`);
  }
  console.error("✗ Could not produce a valid lesson after 3 attempts. Nothing was written.");
  process.exit(1);
}

main().catch((e) => {
  console.error(`✗ ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
