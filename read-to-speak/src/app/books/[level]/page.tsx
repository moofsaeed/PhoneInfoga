import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Fragment, Suspense } from "react";
import { PrintButton } from "@/components/payments/PrintButton";
import { accessControlEnabled, getAccess } from "@/lib/access";
import { LevelSchema, type Lesson } from "@/lib/lesson-schema";
import { getAllLessons } from "@/lib/lessons";
import { SQUARES_PER_WORD } from "@/lib/progress/store";

export const metadata: Metadata = { title: "كتب المستوى للطباعة", robots: { index: false } };

/**
 * The printable books of one level (book 1 and book 2), built from the lesson JSON: cover and
 * contents, then each lesson's passage, word list, word tracking grid, speaking prompts and
 * quiz, and an answer key at the end of each book. Only for buyers of the level or the series.
 * The browser's print dialog turns it into a PDF.
 */
export default function BooksPage({ params }: PageProps<"/books/[level]">) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" aria-busy="true" />}>
      <Books params={params} />
    </Suspense>
  );
}

async function Books({ params }: { params: PageProps<"/books/[level]">["params"] }) {
  const raw = decodeURIComponent((await params).level);
  const parsed = LevelSchema.safeParse(raw);
  if (!parsed.success) notFound();
  const level = parsed.data;

  if (accessControlEnabled()) {
    const access = await getAccess();
    if (!access.user) redirect(`/signin?next=${encodeURIComponent(`/books/${level}`)}`);
    if (!(access.admin || access.allLevels || access.levels.has(level))) {
      return (
        <section className="card mx-auto max-w-xl space-y-4 p-6">
          <h1 className="text-2xl font-bold">كتب المستوى {level} للمشترين</h1>
          <p className="text-muted">النسخة القابلة للطباعة متاحة لمن اشترى هذا المستوى أو السلسلة كاملة.</p>
          <Link href="/pricing" className="btn btn-primary">
            الأسعار
          </Link>
        </section>
      );
    }
  }

  const lessons = (await getAllLessons()).filter((l) => l.level === level);
  const books = ([1, 2] as const).map((book) => ({ book, lessons: lessons.filter((l) => l.book === book) })).filter((b) => b.lessons.length > 0);

  return (
    <div className="book mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center gap-3 print:hidden">
        <PrintButton />
        <Link href="/me" className="btn btn-secondary">
          حسابي
        </Link>
        <p className="w-full text-sm text-muted">
          في نافذة الطباعة اختر «حفظ بصيغة PDF». على الآيفون: مشاركة ← طباعة، ثم شارك المعاينة واحفظها في «الملفات».
        </p>
      </div>
      {books.map(({ book, lessons }, bi) => (
        <article key={book} className={bi > 0 ? "print-break" : undefined} aria-label={`المستوى ${level}، الكتاب ${book}`}>
          <Cover level={level} book={book} lessons={lessons} />
          {lessons.map((lesson, i) => (
            <LessonPages key={lesson.id} lesson={lesson} number={i + 1} />
          ))}
          <AnswerKey lessons={lessons} />
        </article>
      ))}
    </div>
  );
}

function Cover({ level, book, lessons }: { level: string; book: number; lessons: Lesson[] }) {
  return (
    <section className="card mb-8 space-y-6 p-8 print:border-0 print:p-0">
      <div className="text-center">
        <p className="font-display text-4xl font-bold">اقرأ لتتكلم</p>
        <p className="en text-center font-display text-xl text-muted">Read to Speak</p>
        <p className="en mt-6 text-center font-display text-5xl font-bold text-accent">{level}</p>
        <p className="mt-2 text-xl font-semibold">الكتاب {book}</p>
      </div>
      <div>
        <h2 className="mb-2 text-lg font-bold">المحتويات</h2>
        <ol className="space-y-1">
          {lessons.map((l, i) => (
            <li key={l.id} className="flex justify-between gap-4 border-b border-line py-1">
              <span>
                {i + 1}. {l.titleAr}
              </span>
              <span className="en text-muted">{l.title}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="text-sm text-muted">
        طريقة الدرس: استمع، ثم ردّد، ثم اقرأ، ثم تعلّم الكلمات، ثم تكلّم مستخدمًا كل كلمة جديدة. ضع علامة في مربّع كلما استخدمت الكلمة في كلامك.
      </p>
    </section>
  );
}

function LessonPages({ lesson, number }: { lesson: Lesson; number: number }) {
  const paragraphs = lesson.text.split(/\n\s*\n/).filter((p) => p.trim());
  return (
    <section className="print-break mb-10 space-y-6" aria-labelledby={`l-${lesson.id}`}>
      <header>
        <p className="text-sm text-muted">الدرس {number}</p>
        <h2 id={`l-${lesson.id}`} className="text-2xl font-bold">
          {lesson.titleAr}
        </h2>
        <p className="en text-lg text-muted">{lesson.title}</p>
      </header>

      <div className="en space-y-3 text-lg leading-relaxed">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <div className="avoid-break">
        <h3 className="mb-2 text-lg font-bold">الكلمات</h3>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b-2 border-line text-start">
              <th className="p-2 text-start">الكلمة</th>
              <th className="p-2 text-start">المعنى</th>
              <th className="p-2 text-start">مثال</th>
            </tr>
          </thead>
          <tbody>
            {lesson.words.map((w) => (
              <tr key={w.word} className="border-b border-line align-top">
                <td className="en p-2 font-semibold">{w.word}</td>
                <td className="p-2">{w.meaningAr}</td>
                <td className="en p-2">{w.example}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="avoid-break">
        <h3 className="mb-2 text-lg font-bold">شبكة تتبّع الكلمات</h3>
        <p className="mb-2 text-sm text-muted">ضع علامة في مربّع كلما استخدمت الكلمة وأنت تتكلّم. الهدف {SQUARES_PER_WORD} مرات لكل كلمة.</p>
        <ul className="space-y-2">
          {lesson.words.map((w) => (
            <li key={w.word} className="flex items-center justify-between gap-4">
              <span className="en font-semibold">{w.word}</span>
              <span className="flex gap-1" aria-hidden="true">
                {Array.from({ length: SQUARES_PER_WORD }, (_, i) => (
                  <span key={i} className="inline-block h-7 w-7 rounded border-2 border-ink" />
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="avoid-break">
        <h3 className="mb-2 text-lg font-bold">تكلّم</h3>
        <p className="mb-2 text-sm text-muted">أجب بصوت عالٍ، واستخدم كلمات الدرس. اكتب ملاحظات قصيرة إن أردت.</p>
        <ol className="en list-decimal space-y-4 ps-6">
          {lesson.prompts.map((p, i) => (
            <li key={i}>
              {p}
              <span className="mt-6 block border-b border-dashed border-line" aria-hidden="true" />
            </li>
          ))}
        </ol>
      </div>

      <div className="avoid-break">
        <h3 className="mb-2 text-lg font-bold">اختبر فهمك</h3>
        <ol className="en list-decimal space-y-3 ps-6">
          {lesson.quiz.map((q, i) => (
            <li key={i}>
              <p>{q.question}</p>
              <ol className="mt-1 grid gap-1 ps-2 sm:grid-cols-2">
                {q.options.map((o, j) => (
                  <li key={j}>
                    {String.fromCharCode(97 + j)}) {o}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function AnswerKey({ lessons }: { lessons: Lesson[] }) {
  return (
    <section className="print-break mb-10" aria-label="مفتاح الإجابات">
      <h2 className="mb-4 text-2xl font-bold">مفتاح الإجابات</h2>
      <dl className="space-y-3">
        {lessons.map((l, i) => (
          <Fragment key={l.id}>
            <dt className="font-semibold">
              الدرس {i + 1}: {l.titleAr}
            </dt>
            <dd className="en ps-4 text-sm">
              {l.quiz.map((q, n) => `${n + 1}) ${String.fromCharCode(97 + q.options.indexOf(q.answer))} ${q.answer}`).join("   ")}
            </dd>
          </Fragment>
        ))}
      </dl>
    </section>
  );
}
