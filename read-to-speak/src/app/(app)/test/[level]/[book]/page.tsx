import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BookTest } from "@/components/booktest/BookTest";
import { Icon } from "@/components/ui/Icon";
import { accessControlEnabled, canOpen, getAccess } from "@/lib/access";
import type { TestLesson } from "@/lib/book-test/build";
import { bookName, testHref } from "@/lib/book-test/links";
import { LEVELS, LevelSchema, type Lesson, type Level } from "@/lib/lesson-schema";
import { LEVEL_NAMES } from "@/lib/level-names";
import { getAllLessons } from "@/lib/lessons";

export const metadata: Metadata = { title: "اختبار نهاية الكتاب", robots: { index: false } };

/**
 * The end-of-book test of one book: 20 questions built in the browser from the book's ten
 * lessons. The lessons' words and quiz answers are sent only to learners who may open the
 * whole book, as the lesson pages do.
 */
export default function BookTestPage({ params }: PageProps<"/test/[level]/[book]">) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" aria-busy="true" />}>
      <TestFor params={params} />
    </Suspense>
  );
}

async function TestFor({ params }: { params: PageProps<"/test/[level]/[book]">["params"] }) {
  const p = await params;
  const parsed = LevelSchema.safeParse(decodeURIComponent(p.level));
  if (!parsed.success || (p.book !== "1" && p.book !== "2")) notFound();
  const level = parsed.data;
  const book = Number(p.book) as 1 | 2;

  const all = await getAllLessons();
  const lessons = all.filter((l) => l.level === level && l.book === book).sort((a, b) => a.order - b.order);
  if (lessons.length === 0) notFound();

  const heading = (
    <div>
      <nav aria-label="مسار التنقّل" className="text-sm text-muted">
        <Link href={`/lessons#level-${level}`} className="inline-flex min-h-11 min-w-11 items-center underline-offset-4 hover:underline">
          الدروس
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="en">{level}</span> · {bookName(book)}
      </nav>
      <h1 className="mt-2 flex flex-wrap items-center gap-3 text-3xl font-bold sm:text-4xl">
        <Icon name="trophy" className="h-9 w-9 text-accent" />
        اختبار نهاية {bookName(book)}
      </h1>
      <p className="mt-1 text-lg text-muted">
        المستوى <span className="en">{level}</span> · {LEVEL_NAMES[level]}
      </p>
    </div>
  );

  if (accessControlEnabled()) {
    const access = await getAccess();
    if (!lessons.every((l) => canOpen(access, l))) {
      if (!access.user) redirect(`/signin?next=${encodeURIComponent(testHref(level, book))}`);
      return (
        <div className="space-y-6">
          {heading}
          <section className="card max-w-xl space-y-4 p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Icon name="lock" className="h-6 w-6 text-accent" />
              الاختبار لمشتركي المستوى <span className="en">{level}</span>
            </h2>
            <p className="text-muted">يغطي الاختبار دروس الكتاب كلها، فيُفتح مع دروس المستوى. الدرس الأول من كل مستوى مجاني دائمًا.</p>
            <Link href="/pricing" className="btn btn-primary">
              الأسعار
            </Link>
          </section>
        </div>
      );
    }
  }

  return (
    <div className="space-y-6">
      {heading}
      <BookTest level={level} book={book} lessons={lessons.map(toTestLesson)} next={nextBook(all, level, book)} />
    </div>
  );
}

function toTestLesson(l: Lesson): TestLesson {
  return {
    id: l.id,
    order: l.order,
    titleAr: l.titleAr,
    words: l.words.map((w) => ({ word: w.word, forms: w.forms, meaningAr: w.meaningAr, example: w.example })),
    quiz: l.quiz.map((q) => ({ question: q.question, options: q.options, answer: q.answer })),
  };
}

/** The first lesson of the book after this one: book 2 of the level, or book 1 of the next level. */
function nextBook(all: Lesson[], level: Level, book: 1 | 2): { id: string; label: string } | null {
  const nextLevel = LEVELS[LEVELS.indexOf(level) + 1];
  const target = book === 1 ? { level, book: 2 } : nextLevel ? { level: nextLevel, book: 1 } : null;
  if (!target) return null;
  const first = all.filter((l) => l.level === target.level && l.book === target.book).sort((a, b) => a.order - b.order)[0];
  if (!first) return null;
  return { id: first.id, label: target.level === level ? "ابدأ الكتاب الثاني" : `انتقل إلى المستوى ${target.level}` };
}
