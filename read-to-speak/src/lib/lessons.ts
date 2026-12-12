import "server-only";
import { rawLessons } from "@/content/lessons.generated";
import { LEVELS, LessonSchema, type Lesson, type LessonSummary } from "./lesson-schema";

/**
 * Lessons are parsed with zod when this module first loads. Pages are
 * statically generated, so an invalid lesson fails `next build`.
 */
const lessons: Lesson[] = rawLessons
  .map((raw, i) => {
    const parsed = LessonSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error(`Invalid lesson #${i}: ${parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")}`);
    }
    return parsed.data;
  })
  .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.book - b.book || a.order - b.order);

const byId = new Map(lessons.map((l) => [l.id, l]));

export function getAllLessons(): Lesson[] {
  return lessons;
}

export function getLesson(id: string): Lesson | undefined {
  return byId.get(id);
}

export function toSummary(l: Lesson): LessonSummary {
  return { id: l.id, level: l.level, book: l.book, order: l.order, title: l.title, titleAr: l.titleAr };
}

export function getNextLesson(id: string): LessonSummary | null {
  const i = lessons.findIndex((l) => l.id === id);
  const next = i >= 0 ? lessons[i + 1] : undefined;
  return next ? toSummary(next) : null;
}
