import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/components/account/SignOutButton";
import { LEVELS, type Lesson } from "@/lib/lesson-schema";
import { getAllLessons } from "@/lib/lessons";
import { LessonProgressSchema, SQUARES_PER_WORD, STEP_IDS } from "@/lib/progress/store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAccess, planLabel, type Access } from "@/lib/access";
import { createUserSupabase, getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "حسابي", robots: { index: false } };

export default function MePage() {
  if (!isSupabaseConfigured()) redirect("/");
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">حسابي</h1>
      <Suspense fallback={<MeSkeleton />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

type Attempt = { id: number; lesson_id: string; prompt_index: number; answer: string; score: number | null; created_at: string };

async function Dashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/me");
  const supabase = (await createUserSupabase())!;

  const [lessons, progress, attempts, access] = await Promise.all([
    getAllLessons(),
    supabase.from("lesson_progress").select("lesson_id, state, completed_at").eq("user_id", user.id),
    supabase
      .from("speaking_attempts")
      .select("id, lesson_id, prompt_index, answer, score, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(300),
    getAccess(),
  ]);
  if (progress.error) console.error(`[me] progress: ${progress.error.message}`);
  if (attempts.error) console.error(`[me] attempts: ${attempts.error.message}`);

  const byId = new Map(lessons.map((l) => [l.id, l]));
  const completed = new Set<string>();
  let wordsMastered = 0;
  for (const row of (progress.data ?? []) as { lesson_id: string; state: unknown; completed_at: string | null }[]) {
    const state = LessonProgressSchema.safeParse(row.state);
    if (!state.success) continue;
    if (row.completed_at || STEP_IDS.every((s) => state.data.steps[s])) completed.add(row.lesson_id);
    wordsMastered += Object.values(state.data.wordUses).filter((n) => n >= SQUARES_PER_WORD).length;
  }
  const allAttempts = (attempts.data ?? []) as Attempt[];
  const scored = allAttempts.filter((a) => typeof a.score === "number");
  const average = scored.length ? scored.reduce((s, a) => s + (a.score ?? 0), 0) / scored.length : null;

  return (
    <>
      <section className="card flex flex-wrap items-center justify-between gap-4 p-5" aria-label="الحساب">
        <div className="min-w-0">
          <p className="en truncate font-semibold">{user.email}</p>
          <p className="text-sm text-muted">الخطة: {planLabel(access)}</p>
        </div>
        <SignOutButton />
      </section>

      <BooksSection access={access} />

      <section aria-labelledby="totals" className="grid grid-cols-3 gap-3">
        <h2 id="totals" className="sr-only">
          ملخّص
        </h2>
        <Stat value={completed.size} label="درس مكتمل" />
        <Stat value={wordsMastered} label="كلمة أتقنتها (٥/٥)" />
        <Stat value={average === null ? "—" : average.toFixed(1)} label="متوسط درجة الكلام" />
      </section>

      <section className="card p-5" aria-labelledby="levels-progress">
        <h2 id="levels-progress" className="text-xl font-bold">
          الدروس المكتملة في كل مستوى
        </h2>
        <ul className="mt-4 space-y-3">
          {LEVELS.map((level) => {
            const total = lessons.filter((l) => l.level === level).length;
            const done = [...completed].filter((id) => byId.get(id)?.level === level).length;
            const pct = total ? Math.round((done / total) * 100) : 0;
            return (
              <li key={level} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3">
                <span className="en font-semibold">{level}</span>
                <span className="h-3 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`${done} من ${total}`}>
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                </span>
                <span className="text-sm text-muted">
                  {done} / {total}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card p-5" aria-labelledby="score-trend">
        <h2 id="score-trend" className="text-xl font-bold">
          درجة الكلام مع الوقت
        </h2>
        <p className="mt-1 text-sm text-muted">متوسط درجتك (من ١٠) في كل يوم تمرّنت فيه، آخر ١٤ يومًا.</p>
        <ScoreChart attempts={scored} />
      </section>

      <section className="card p-5" aria-labelledby="recent">
        <h2 id="recent" className="text-xl font-bold">
          آخر ١٠ محاولات
        </h2>
        {allAttempts.length === 0 ? (
          <p className="mt-3 text-muted">
            لا محاولات بعد. افتح درسًا وجرّب خطوة «تكلّم».{" "}
            <Link href="/lessons" className="font-semibold underline underline-offset-4">
              الدروس
            </Link>
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {allAttempts.slice(0, 10).map((a) => (
              <AttemptRow key={a.id} attempt={a} lesson={byId.get(a.lesson_id)} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="card p-4 text-center">
      <p className="en text-center font-display text-3xl font-bold">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}

const dayFormat = new Intl.DateTimeFormat("ar", { day: "numeric", month: "short", timeZone: "UTC" });

function ScoreChart({ attempts }: { attempts: Attempt[] }) {
  const days = new Map<string, number[]>();
  for (const a of attempts) {
    const day = a.created_at.slice(0, 10);
    days.set(day, [...(days.get(day) ?? []), a.score ?? 0]);
  }
  const points = [...days.entries()]
    .sort(([x], [y]) => (x < y ? -1 : 1))
    .slice(-14)
    .map(([day, scores]) => ({ day, avg: scores.reduce((s, n) => s + n, 0) / scores.length, count: scores.length }));
  if (points.length === 0) return <p className="mt-3 text-muted">تظهر هنا درجاتك بعد أول تصحيح.</p>;
  return (
    <ol className="mt-4 flex h-44 items-end gap-2" aria-label="متوسط الدرجة في كل يوم">
      {points.map((p) => (
        <li key={p.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <span className="en text-xs font-semibold">{p.avg.toFixed(1)}</span>
          <span
            className="w-full max-w-10 rounded-t-md bg-accent"
            style={{ height: `${Math.max(4, (p.avg / 10) * 100)}%` }}
            title={`${p.count} محاولة`}
          />
          <span className="w-full truncate text-center text-[0.7rem] text-muted">{dayFormat.format(new Date(p.day))}</span>
        </li>
      ))}
    </ol>
  );
}

const dateTimeFormat = new Intl.DateTimeFormat("ar", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "UTC" });

function AttemptRow({ attempt, lesson }: { attempt: Attempt; lesson: Lesson | undefined }) {
  return (
    <li className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-semibold">
          {lesson ? (
            <Link href={`/lesson/${lesson.id}`} className="underline-offset-4 hover:underline">
              {lesson.titleAr}
            </Link>
          ) : (
            <span className="en">{attempt.lesson_id}</span>
          )}
          <span className="ms-2 text-sm font-normal text-muted">السؤال {attempt.prompt_index + 1}</span>
        </p>
        <p className="en mt-1 line-clamp-2 text-sm text-muted">{attempt.answer}</p>
        <p className="mt-1 text-xs text-muted">{dateTimeFormat.format(new Date(attempt.created_at))}</p>
      </div>
      {attempt.score !== null && (
        <span className="en shrink-0 rounded-full bg-accent-soft px-3 py-1 text-sm font-bold" aria-label={`الدرجة ${attempt.score} من 10`}>
          {attempt.score}/10
        </span>
      )}
    </li>
  );
}

function MeSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="جارٍ التحميل">
      <div className="card h-20 animate-pulse" />
      <div className="grid grid-cols-3 gap-3">
        <div className="card h-24 animate-pulse" />
        <div className="card h-24 animate-pulse" />
        <div className="card h-24 animate-pulse" />
      </div>
      <div className="card h-56 animate-pulse" />
    </div>
  );
}

/** Printable books of the levels the learner owns, or a way to buy them. */
function BooksSection({ access }: { access: Access }) {
  const owned = LEVELS.filter((l) => access.admin || access.allLevels || access.levels.has(l));
  return (
    <section className="card space-y-3 p-5" aria-labelledby="books">
      <h2 id="books" className="text-lg font-bold">
        كتبك للطباعة
      </h2>
      {owned.length ? (
        <ul className="flex flex-wrap gap-2">
          {owned.map((l) => (
            <li key={l}>
              <Link href={`/books/${encodeURIComponent(l)}`} className="btn btn-secondary btn-sm en">
                {l}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">
          اشترِ مستوى أو السلسلة كاملة لتفتح كل الدروس وتحصل على الكتب بنسخة PDF.{" "}
          <Link href="/pricing" className="underline underline-offset-4">
            الأسعار
          </Link>
        </p>
      )}
    </section>
  );
}
