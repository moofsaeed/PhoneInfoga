"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { AIError } from "@/lib/ai";
import { getAdminUser, getDbLessonRow, getDbLessonRows } from "@/lib/admin";
import { defaultLessonId, generateLesson, LessonGenerationError, nextOrder } from "@/lib/lesson-generator";
import { LESSON_ID_PATTERN, LessonSchema, LevelSchema, type Lesson } from "@/lib/lesson-schema";
import { LESSONS_TAG, getAllLessons } from "@/lib/lessons";
import { createAdminSupabase } from "@/lib/supabase/server";

export type GenerateResult = { ok: true; json: string } | { ok: false; error: string };
export type SaveResult = { ok: true; id: string; status: "draft" | "published" } | { ok: false; errors: string[] };

const GenerateInput = z.object({
  level: LevelSchema,
  book: z.union([z.literal(1), z.literal(2)]),
  title: z.string().trim().min(3).max(90),
  topic: z.string().trim().max(500).optional(),
  order: z.number().int().min(1).max(99).optional(),
  id: z.string().trim().max(80).optional(),
});

/** Lessons from files and the database (drafts too), parsed; used for ids, numbering and word reuse. */
async function knownLessons(): Promise<Lesson[]> {
  const byId = new Map((await getAllLessons()).map((l) => [l.id, l]));
  for (const row of await getDbLessonRows()) {
    const parsed = LessonSchema.safeParse(row.data);
    if (parsed.success) byId.set(row.id, parsed.data);
  }
  return [...byId.values()];
}

export async function generateLessonAction(input: z.input<typeof GenerateInput>): Promise<GenerateResult> {
  if (!(await getAdminUser())) return { ok: false, error: "غير مسموح." };
  const parsed = GenerateInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "املأ المستوى والكتاب وعنوانًا إنجليزيًا من 3 أحرف على الأقل." };
  const { level, book, title, topic } = parsed.data;

  const existing = await knownLessons();
  const id = parsed.data.id || defaultLessonId(level, title);
  if (!LESSON_ID_PATTERN.test(id)) return { ok: false, error: `المعرّف "${id}" غير صالح: حروف إنجليزية صغيرة وأرقام وشرطات فقط.` };
  const order = parsed.data.order ?? nextOrder(existing, level, book);
  const avoidWords = [...new Set(existing.filter((l) => l.id !== id).flatMap((l) => l.words.map((w) => w.word)))];

  try {
    // The page allows 300 seconds (maxDuration); keep a margin for the rest of the request.
    const lesson = await generateLesson({ id, level, book, order, title, topic: topic || undefined, avoidWords, deadlineMs: 270_000 });
    return { ok: true, json: JSON.stringify(lesson, null, 2) };
  } catch (e) {
    console.error(`[admin] generation failed: ${e instanceof Error ? e.message : String(e)}`);
    if (e instanceof AIError && e.kind === "not_configured") return { ok: false, error: "مزوّد الذكاء الاصطناعي غير مُعدّ على الخادم." };
    if (e instanceof LessonGenerationError) return { ok: false, error: "لم ينجح التوليد في الوقت المتاح. غيّر العنوان أو الموضوع وحاول مرة أخرى." };
    return { ok: false, error: "تعذّر التوليد الآن. حاول مرة أخرى بعد قليل." };
  }
}

/** Validates the JSON with LessonSchema and stores it in the lessons table as a draft or published. */
export async function saveLessonAction(json: string, status: "draft" | "published"): Promise<SaveResult> {
  const user = await getAdminUser();
  const admin = createAdminSupabase();
  if (!user || !admin) return { ok: false, errors: ["غير مسموح."] };
  if (status !== "draft" && status !== "published") return { ok: false, errors: ["حالة غير معروفة."] };
  if (json.length > 100_000) return { ok: false, errors: ["النص أطول من المسموح."] };

  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (e) {
    return { ok: false, errors: [`JSON غير صالح: ${e instanceof Error ? e.message : String(e)}`] };
  }
  const parsed = LessonSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join(".") || "(الدرس)"}: ${i.message}`) };
  const lesson = parsed.data;

  // Two lessons must not share a slot (level, book, number), whether they come from files or the database.
  const others = (await knownLessons()).filter((l) => l.id !== lesson.id);
  const clash = others.find((l) => l.level === lesson.level && l.book === lesson.book && l.order === lesson.order);
  if (clash) return { ok: false, errors: [`الدرس "${clash.id}" يحمل الرقم نفسه (${lesson.level}، الكتاب ${lesson.book}، الدرس ${lesson.order}). غيّر order.`] };

  const previous = await getDbLessonRow(lesson.id);
  const now = new Date().toISOString();
  const { error } = await admin.from("lessons").upsert(
    {
      id: lesson.id,
      level: lesson.level,
      book: lesson.book,
      lesson_order: lesson.order,
      data: lesson,
      status,
      created_by: previous ? undefined : user.id,
      updated_at: now,
      published_at: status === "published" ? now : (previous?.published_at ?? null),
    },
    { onConflict: "id" },
  );
  if (error) {
    console.error(`[admin] save failed: ${error.message}`);
    return { ok: false, errors: ["تعذّر الحفظ في قاعدة البيانات."] };
  }
  if (status === "published" || previous?.status === "published") updateTag(LESSONS_TAG);
  return { ok: true, id: lesson.id, status };
}

/** Removes the database copy. A file with the same id becomes the live lesson again. */
export async function deleteDbLessonAction(id: string): Promise<{ ok: boolean }> {
  const admin = createAdminSupabase();
  if (!(await getAdminUser()) || !admin || typeof id !== "string") return { ok: false };
  const previous = await getDbLessonRow(id);
  const { error } = await admin.from("lessons").delete().eq("id", id);
  if (error) {
    console.error(`[admin] delete failed: ${error.message}`);
    return { ok: false };
  }
  if (previous?.status === "published") updateTag(LESSONS_TAG);
  return { ok: true };
}
