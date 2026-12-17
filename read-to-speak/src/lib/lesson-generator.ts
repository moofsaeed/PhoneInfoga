import "server-only";
import { AIError, generateJSON, getProviderInfo } from "./ai";
import { lessonGenerationSystemPrompt, lessonGenerationUserPrompt } from "./ai/prompts";
import { LESSON_ID_PATTERN, LessonBodySchema, LessonSchema, type Lesson, type Level } from "./lesson-schema";
import { findMissingWords } from "./words";

/**
 * Lesson generation, shared by the CLI (scripts/generate-lesson.ts) and /admin.
 * Asks the AI for a lesson (JSON checked with zod), checks every target word appears in the
 * passage and retries with feedback up to 3 times. Writes nothing: callers decide where it goes.
 */

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function defaultLessonId(level: Level, title: string): string {
  return `${slugify(level.replace("+", "-plus"))}-${slugify(title)}`;
}

/** The next free lesson number in a book. */
export function nextOrder(existing: Pick<Lesson, "level" | "book" | "order">[], level: Level, book: 1 | 2): number {
  return Math.max(0, ...existing.filter((l) => l.level === level && l.book === book).map((l) => l.order)) + 1;
}

export type GenerateInput = {
  id: string;
  level: Level;
  book: 1 | 2;
  order: number;
  title: string;
  topic?: string;
  /** Target words already used by other lessons. */
  avoidWords: string[];
  onProgress?: (message: string) => void;
  /**
   * Total time for all attempts together, SDK retries included. Set it when the caller has a hard
   * limit (the admin Server Action runs inside a 300-second function). Default: no overall limit.
   */
  deadlineMs?: number;
};

const ATTEMPT_TIMEOUT_MS = 240_000;
/** An attempt with less time than this left is not started. */
const MIN_ATTEMPT_MS = 30_000;

export class LessonGenerationError extends Error {}

export async function generateLesson(input: GenerateInput): Promise<Lesson> {
  const { id, level, book, order, title, topic, avoidWords, onProgress, deadlineMs } = input;
  const endsAt = deadlineMs ? Date.now() + deadlineMs : Infinity;
  if (!LESSON_ID_PATTERN.test(id) || id.length > 80) throw new LessonGenerationError(`invalid id "${id}" (lowercase letters, digits and dashes)`);
  const { provider, model } = getProviderInfo();
  onProgress?.(`Generating ${level} book ${book} lesson ${order}: "${title}" with ${provider} (${model})…`);

  let feedback: string | undefined;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const left = endsAt - Date.now();
    if (left < MIN_ATTEMPT_MS) throw new LessonGenerationError(`Ran out of time after ${attempt - 1} attempt(s).`);
    const timeoutMs = Math.min(ATTEMPT_TIMEOUT_MS, left);
    let body;
    try {
      body = await generateJSON({
        system: lessonGenerationSystemPrompt(),
        messages: [{ role: "user", content: lessonGenerationUserPrompt({ level, title, topic, avoidWords, feedback }) }],
        schema: LessonBodySchema,
        schemaName: "lesson",
        maxTokens: 8000,
        timeoutMs,
        // Also bounds the SDK's own retries, which each get a fresh request timeout.
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e) {
      if (e instanceof AIError && e.kind === "invalid_output" && attempt < 3) {
        onProgress?.(`  attempt ${attempt}: ${e.message} Retrying…`);
        feedback = "Your output did not match the required JSON format and field limits. Follow every requirement exactly.";
        continue;
      }
      throw e;
    }

    const missing = findMissingWords(body.text, body.words);
    const checked = LessonSchema.safeParse({ id, level, book, order, ...body });
    if (missing.length === 0 && checked.success) return checked.data;

    const problems = [
      ...missing.map((w) => `- The target word "${w}" does not appear in the passage (as the base form or a listed form).`),
      ...(checked.success ? [] : checked.error.issues.filter((i) => !String(i.message).includes("does not appear")).map((i) => `- ${i.path.join(".")}: ${i.message}`)),
    ];
    feedback = problems.join("\n");
    onProgress?.(`  attempt ${attempt} rejected:\n${feedback}`);
  }
  throw new LessonGenerationError("Could not produce a valid lesson after 3 attempts.");
}
