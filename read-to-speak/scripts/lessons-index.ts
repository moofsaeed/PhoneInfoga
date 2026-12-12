/**
 * Validates every lesson in content/lessons/ with zod (including the rule that
 * each target word appears in the passage) and regenerates the lessons index.
 * Runs automatically before `next dev` and `next build`.
 */
import { loadAllLessons, writeLessonIndex } from "./lib/lesson-files";

try {
  const lessons = loadAllLessons();
  writeLessonIndex(lessons);
  console.log(`✓ ${lessons.length} lessons valid, index written.`);
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
