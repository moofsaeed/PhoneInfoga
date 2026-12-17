import "server-only";
import type { Lesson } from "./lesson-schema";
import { isSupabaseConfigured } from "./supabase/config";
import { createUserSupabase, getCurrentUser, isAdminEmail, type CurrentUser } from "./supabase/server";

/**
 * Who may open which lesson.
 * - Free plan: the first lesson of each level (book 1, lesson 1).
 * - profiles.plan = 'series', or a 'series' purchase: every lesson.
 * - A 'level-B1' (etc.) purchase: every lesson of that level. Level access always comes from
 *   purchases rows: profiles.plan = 'level' is only a summary (it does not say which level),
 *   so the payment webhook writes a purchases row for every sale.
 * - Admins (ADMIN_EMAILS): everything.
 * profiles.plan and purchases are written only by the server (see the grants in the first
 * migration), so the browser cannot unlock lessons. Without Supabase, every lesson is open.
 */
export function accessControlEnabled(): boolean {
  return isSupabaseConfigured();
}

export function isFreeLesson(lesson: Pick<Lesson, "book" | "order">): boolean {
  return lesson.book === 1 && lesson.order === 1;
}

export type Access = {
  user: CurrentUser | null;
  admin: boolean;
  allLevels: boolean;
  levels: ReadonlySet<string>;
};

const NO_ACCESS: Access = { user: null, admin: false, allLevels: false, levels: new Set() };

/** Reads the learner's plan and purchases with their own session (row-level security applies). */
export async function getAccess(): Promise<Access> {
  const user = await getCurrentUser();
  if (!user) return NO_ACCESS;
  const admin = isAdminEmail(user.email);
  if (admin) return { user, admin, allLevels: true, levels: new Set() };

  const supabase = await createUserSupabase();
  if (!supabase) return { ...NO_ACCESS, user };
  const [profile, purchases] = await Promise.all([
    supabase.from("profiles").select("plan").eq("id", user.id).maybeSingle(),
    supabase.from("purchases").select("product").eq("user_id", user.id),
  ]);
  if (profile.error) console.error(`[access] profile: ${profile.error.message}`);
  if (purchases.error) console.error(`[access] purchases: ${purchases.error.message}`);

  const products = ((purchases.data ?? []) as { product: string }[]).map((p) => p.product);
  const allLevels = (profile.data as { plan?: string } | null)?.plan === "series" || products.includes("series");
  const levels = new Set(products.filter((p) => p.startsWith("level-")).map((p) => p.slice("level-".length)));
  return { user, admin: false, allLevels, levels };
}

export function canOpen(access: Access, lesson: Pick<Lesson, "book" | "order" | "level">): boolean {
  return isFreeLesson(lesson) || access.allLevels || access.levels.has(lesson.level);
}

/** For API routes: may the current request use this lesson? */
export async function canOpenLesson(lesson: Pick<Lesson, "book" | "order" | "level">): Promise<boolean> {
  if (!accessControlEnabled() || isFreeLesson(lesson)) return true;
  return canOpen(await getAccess(), lesson);
}

/** The plan in Arabic, from the same check that unlocks lessons. */
export function planLabel(access: Access): string {
  if (access.admin) return "مشرف (كل الدروس)";
  if (access.allLevels) return "السلسلة كاملة";
  if (access.levels.size) return `مستوى ${[...access.levels].join("، ")}`;
  return "مجانية (الدرس الأول من كل مستوى)";
}
