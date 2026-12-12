import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { chatOpening } from "@/lib/ai/prompts";
import { getAllLessons, getLesson, getNextLesson } from "@/lib/lessons";

// Every lesson page is produced at build time.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return getAllLessons().map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: PageProps<"/lesson/[id]">): Promise<Metadata> {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) return { title: "الدرس غير موجود" };
  return {
    title: `${lesson.titleAr} (${lesson.level})`,
    description: `درس ${lesson.level}: ${lesson.title}. استمع، ردّد، اقرأ، تعلّم خمس كلمات، ثم استخدمها في الكلام.`,
  };
}

export default async function LessonPage({ params }: PageProps<"/lesson/[id]">) {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) notFound();

  return (
    <div className="space-y-6">
      <div>
        <nav aria-label="مسار التنقّل" className="text-sm text-muted">
          <Link href="/#levels" className="inline-flex min-h-11 min-w-11 items-center underline-offset-4 hover:underline">
            الدروس
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="en">{lesson.level}</span> · الكتاب {lesson.book === 1 ? "الأول" : "الثاني"} · الدرس {lesson.order}
        </nav>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{lesson.titleAr}</h1>
        <p className="en mt-1 text-lg text-muted">{lesson.title}</p>
      </div>
      <LessonPlayer lesson={lesson} next={getNextLesson(lesson.id)} chatOpening={chatOpening(lesson)} />
    </div>
  );
}
