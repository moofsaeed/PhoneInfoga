import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { LockedLesson } from "@/components/lesson/LockedLesson";
import { accessControlEnabled, canOpen, getAccess, isFreeLesson } from "@/lib/access";
import { chatOpening } from "@/lib/ai/prompts";
import type { Lesson } from "@/lib/lesson-schema";
import { getAllLessons, getLesson, getNextLesson } from "@/lib/lessons";

// The shell (title, breadcrumb) is static. Free lessons are static in full. A paid lesson's
// content is rendered per request, on the server, only for learners who may open it, so it
// never appears in the prerendered HTML.
export const ensureStatic = "shell";

export async function generateStaticParams() {
  return (await getAllLessons()).map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: PageProps<"/lesson/[id]">): Promise<Metadata> {
  const { id } = await params;
  const lesson = await getLesson(id);
  if (!lesson) return { title: "الدرس غير موجود" };
  return {
    title: `${lesson.titleAr} (${lesson.level})`,
    description: `درس ${lesson.level}: ${lesson.title}. استمع، ردّد، اقرأ، تعلّم خمس كلمات، ثم استخدمها في الكلام.`,
  };
}

export default async function LessonPage({ params }: PageProps<"/lesson/[id]">) {
  const { id } = await params;
  const lesson = await getLesson(id);
  if (!lesson) notFound();
  const open = !accessControlEnabled() || isFreeLesson(lesson);

  return (
    <div className="space-y-6">
      <div>
        <nav aria-label="مسار التنقّل" className="text-sm text-muted">
          <Link href="/lessons" className="inline-flex min-h-11 min-w-11 items-center underline-offset-4 hover:underline">
            الدروس
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="en">{lesson.level}</span> · الكتاب {lesson.book === 1 ? "الأول" : "الثاني"} · الدرس {lesson.order}
        </nav>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{lesson.titleAr}</h1>
        <p className="mt-1 text-lg text-muted">
          <span className="en">{lesson.title}</span>
        </p>
      </div>
      {open ? (
        <Player lesson={lesson} />
      ) : (
        <Suspense fallback={<LessonSkeleton />}>
          <GatedLesson lesson={lesson} />
        </Suspense>
      )}
    </div>
  );
}

async function Player({ lesson }: { lesson: Lesson }) {
  return <LessonPlayer lesson={lesson} next={await getNextLesson(lesson.id)} chatOpening={chatOpening(lesson)} />;
}

/** Reads the session: the lesson content is sent only to learners whose plan includes it. */
async function GatedLesson({ lesson }: { lesson: Lesson }) {
  const access = await getAccess();
  if (canOpen(access, lesson)) return <Player lesson={lesson} />;
  const freeLesson = (await getAllLessons()).find((l) => l.level === lesson.level && isFreeLesson(l));
  return (
    <LockedLesson
      lessonId={lesson.id}
      level={lesson.level}
      signedIn={access.user !== null}
      freeLesson={freeLesson ? { id: freeLesson.id, titleAr: freeLesson.titleAr } : null}
    />
  );
}

function LessonSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="جارٍ تحميل الدرس">
      <div className="card h-14 animate-pulse" />
      <div className="card h-80 animate-pulse" />
    </div>
  );
}
