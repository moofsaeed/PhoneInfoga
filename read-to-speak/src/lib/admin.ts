import "server-only";
import { notFound, redirect } from "next/navigation";
import { LessonSchema, type Lesson } from "./lesson-schema";
import { getFileLessons } from "./lessons";
import { createAdminSupabase, getCurrentUser, isAdminEmail, type CurrentUser } from "./supabase/server";

/**
 * Server-side admin check (ADMIN_EMAILS). Signed out: go to sign-in. Signed in but not an
 * admin: 404, so the admin area is not advertised.
 */
export async function requireAdminPage(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(next)}`);
  if (!isAdminEmail(user.email) || !createAdminSupabase()) notFound();
  return user;
}

/** For Server Actions: returns the admin user or null. */
export async function getAdminUser(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user && isAdminEmail(user.email) && createAdminSupabase() ? user : null;
}

export type DbLessonRow = {
  id: string;
  status: "draft" | "published";
  data: unknown;
  updated_at: string;
  published_at: string | null;
};

export type AdminLessonItem = {
  id: string;
  level: string;
  book: number;
  order: number;
  title: string;
  titleAr: string;
  file: boolean;
  db: { status: "draft" | "published"; updatedAt: string; valid: boolean } | null;
};

export async function getDbLessonRows(): Promise<DbLessonRow[]> {
  const admin = createAdminSupabase();
  if (!admin) return [];
  const { data, error } = await admin.from("lessons").select("id, status, data, updated_at, published_at");
  if (error) throw new Error(`Could not read lessons: ${error.message}`);
  return (data ?? []) as DbLessonRow[];
}

export async function getDbLessonRow(id: string): Promise<DbLessonRow | null> {
  const admin = createAdminSupabase();
  if (!admin) return null;
  const { data, error } = await admin.from("lessons").select("id, status, data, updated_at, published_at").eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not read lesson: ${error.message}`);
  return (data as DbLessonRow | null) ?? null;
}

/** Every lesson an admin can see: files and database rows (drafts included). */
export async function getAdminLessons(): Promise<AdminLessonItem[]> {
  const rows = await getDbLessonRows();
  const items = new Map<string, AdminLessonItem>();
  for (const l of getFileLessons()) {
    items.set(l.id, { id: l.id, level: l.level, book: l.book, order: l.order, title: l.title, titleAr: l.titleAr, file: true, db: null });
  }
  for (const row of rows) {
    const parsed = LessonSchema.safeParse(row.data);
    const base = items.get(row.id);
    const l: Partial<Lesson> = parsed.success ? parsed.data : ((row.data ?? {}) as Partial<Lesson>);
    items.set(row.id, {
      id: row.id,
      level: l.level ?? base?.level ?? "?",
      book: l.book ?? base?.book ?? 0,
      order: l.order ?? base?.order ?? 0,
      title: l.title ?? base?.title ?? row.id,
      titleAr: l.titleAr ?? base?.titleAr ?? row.id,
      file: Boolean(base),
      db: { status: row.status, updatedAt: row.updated_at, valid: parsed.success },
    });
  }
  const levels = ["A2", "B1", "B1+", "B2", "B2+", "C1"];
  return [...items.values()].sort(
    (a, b) => levels.indexOf(a.level) - levels.indexOf(b.level) || a.book - b.book || a.order - b.order || a.id.localeCompare(b.id),
  );
}

/** The lesson an admin edits: the database copy if there is one, else the file. */
export async function getEditableLesson(id: string): Promise<{ data: unknown; status: "draft" | "published" | null; file: boolean } | null> {
  const row = await getDbLessonRow(id);
  const file = getFileLessons().find((l) => l.id === id);
  if (row) return { data: row.data, status: row.status, file: Boolean(file) };
  if (file) return { data: file, status: null, file: true };
  return null;
}

/**
 * For the AI routes when an admin previews a lesson in /admin: the copy being edited, draft
 * included. Returns null for anyone who is not an admin, or when that copy is not valid.
 */
export async function getPreviewLesson(id: string): Promise<Lesson | null> {
  if (!(await getAdminUser())) return null;
  try {
    const editable = await getEditableLesson(id);
    const parsed = LessonSchema.safeParse(editable?.data);
    return parsed.success && parsed.data.id === id ? parsed.data : null;
  } catch (e) {
    console.error(`[admin] could not load preview lesson "${id}": ${e instanceof Error ? e.message : String(e)}`);
    return null;
  }
}
