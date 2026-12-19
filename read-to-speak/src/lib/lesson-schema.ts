import { z } from "zod";
import { formsOf, findMissingWords } from "./words";

export const LEVELS = ["Pre-A1", "A1", "A2", "B1", "B1+", "B2", "B2+", "C1"] as const;
export type Level = (typeof LEVELS)[number];

export const LevelSchema = z.enum(LEVELS);

export const WordSchema = z.object({
  word: z.string().trim().min(1).max(40),
  forms: z.array(z.string().trim().min(1).max(40)).max(8),
  meaningAr: z.string().trim().min(1).max(160),
  example: z.string().trim().min(3).max(220),
});

export const QuizItemSchema = z
  .object({
    question: z.string().trim().min(3).max(220),
    options: z.array(z.string().trim().min(1).max(160)).min(2).max(5),
    answer: z.string().trim().min(1).max(160),
  })
  .refine((q) => q.options.includes(q.answer), {
    message: "quiz answer must be exactly one of the options",
    path: ["answer"],
  })
  .refine((q) => new Set(q.options).size === q.options.length, {
    message: "quiz options must be unique",
    path: ["options"],
  });

/** Everything the AI writes for a lesson (no id/level/book/order). */
export const LessonBodySchema = z.object({
  title: z.string().trim().min(3).max(90),
  titleAr: z.string().trim().min(2).max(90),
  text: z.string().trim().min(200).max(2400),
  words: z.array(WordSchema).length(5),
  quiz: z.array(QuizItemSchema).min(3).max(6),
  prompts: z.array(z.string().trim().min(5).max(220)).length(3),
});

export const LESSON_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const LessonSchema = LessonBodySchema.extend({
  id: z.string().regex(LESSON_ID_PATTERN).max(80),
  level: LevelSchema,
  book: z.union([z.literal(1), z.literal(2)]),
  order: z.number().int().min(1).max(99),
}).superRefine((lesson, ctx) => {
  const missing = findMissingWords(lesson.text, lesson.words);
  for (const word of missing) {
    ctx.addIssue({
      code: "custom",
      message: `target word "${word}" (or one of its forms) does not appear in the passage`,
      path: ["words"],
    });
  }
  const seen = new Set<string>();
  for (const w of lesson.words) {
    for (const f of formsOf(w)) {
      const key = f.toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({ code: "custom", message: `form "${f}" is used by two target words`, path: ["words"] });
      }
      seen.add(key);
    }
  }
});

export type Lesson = z.infer<typeof LessonSchema>;
export type LessonWord = z.infer<typeof WordSchema>;
export type QuizItem = z.infer<typeof QuizItemSchema>;

/** The lightweight shape used for listings and "next lesson" links. */
export type LessonSummary = Pick<Lesson, "id" | "level" | "book" | "order" | "title" | "titleAr">;
