import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { rawLessons } from "@/content/lessons.generated";
import { createAdminSupabase } from "@/lib/supabase/server";
import { LEVELS, LessonSchema, type Lesson, type LessonSummary } from "./lesson-schema";

/** Cache tag for the merged lesson list. Publishing in /admin calls updateTag(LESSONS_TAG). */
export const LESSONS_TAG = "lessons";

export type LessonSource = "file" | "db";

function compare(a: Lesson, b: Lesson): number {
  return LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.book - b.book || a.order - b.order || a.id.localeCompare(b.id);
}

/**
 * Lessons from content/lessons/*.json, parsed with zod when this module first loads.
 * An invalid file fails `next build`.
 */
const fileLessons: Lesson[] = rawLessons
  .map((raw, i) => {
    const parsed = LessonSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error(`Invalid lesson #${i}: ${parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")}`);
    }
    return parsed.data;
  })
  .sort(compare);

export function getFileLessons(): Lesson[] {
  return fileLessons;
}

/**
 * Published lessons from the `lessons` table (written in /admin). Every row is validated with
 * LessonSchema again; an invalid row is skipped and logged rather than breaking the site.
 * Returns [] when Supabase is not configured. Throws when the database cannot be read, so the
 * cached callers below do not keep a file-only result; their uncached wrappers fall back.
 */
async function loadPublishedDbLessons(): Promise<Lesson[]> {
  const admin = createAdminSupabase();
  if (!admin) return [];
  const { data, error } = await admin.from("lessons").select("id, data").eq("status", "published");
  if (error) throw new Error(error.message);
  const out: Lesson[] = [];
  for (const row of (data ?? []) as { id: string; data: unknown }[]) {
    const parsed = LessonSchema.safeParse(row.data);
    if (parsed.success && parsed.data.id === row.id) out.push(parsed.data);
    else console.error(`[lessons] skipped invalid published lesson "${row.id}"`);
  }
  return out;
}

function mergeWithFiles(db: Lesson[]): Lesson[] {
  if (db.length === 0) return fileLessons;
  const byId = new Map(fileLessons.map((l) => [l.id, l]));
  for (const l of db) byId.set(l.id, l);
  return [...byId.values()].sort(compare);
}

function logDbError(what: string, e: unknown) {
  console.error(`[lessons] could not load ${what} from the database: ${e instanceof Error ? e.message : String(e)}`);
}

async function cachedAllLessons(): Promise<Lesson[]> {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("minutes");
  return mergeWithFiles(await loadPublishedDbLessons());
}

/**
 * Every lesson: the JSON files merged with published database lessons (a database lesson with
 * the same id replaces the file). Cached, and refreshed when an admin publishes. If the database
 * cannot be read, the file lessons are served for this request only.
 */
export async function getAllLessons(): Promise<Lesson[]> {
  try {
    return await cachedAllLessons();
  } catch (e) {
    logDbError("lessons", e);
    return fileLessons;
  }
}

/*
 * The single-lesson lookups have their own cache entries, keyed by id. A lesson page for an id
 * that was not prerendered resumes from data cached at build time; a per-id entry did not exist
 * then, so a lesson published after the build is found right away.
 */

async function cachedLesson(id: string): Promise<Lesson | undefined> {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("minutes");
  const admin = createAdminSupabase();
  if (admin) {
    const { data, error } = await admin.from("lessons").select("data").eq("id", id).eq("status", "published").maybeSingle();
    if (error) throw new Error(error.message);
    if (data) {
      const parsed = LessonSchema.safeParse((data as { data: unknown }).data);
      if (parsed.success && parsed.data.id === id) return parsed.data;
      console.error(`[lessons] skipped invalid published lesson "${id}"`);
    }
  }
  return fileLessons.find((l) => l.id === id);
}

export async function getLesson(id: string): Promise<Lesson | undefined> {
  try {
    return await cachedLesson(id);
  } catch (e) {
    logDbError(`lesson "${id}"`, e);
    return fileLessons.find((l) => l.id === id);
  }
}

export function toSummary(l: Lesson): LessonSummary {
  return { id: l.id, level: l.level, book: l.book, order: l.order, title: l.title, titleAr: l.titleAr };
}

async function cachedNextLesson(id: string): Promise<LessonSummary | null> {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("minutes");
  return nextOf(mergeWithFiles(await loadPublishedDbLessons()), id);
}

function nextOf(lessons: Lesson[], id: string): LessonSummary | null {
  const i = lessons.findIndex((l) => l.id === id);
  const next = i >= 0 ? lessons[i + 1] : undefined;
  return next ? toSummary(next) : null;
}

export async function getNextLesson(id: string): Promise<LessonSummary | null> {
  try {
    return await cachedNextLesson(id);
  } catch (e) {
    logDbError("lessons", e);
    return nextOf(fileLessons, id);
  }
}
