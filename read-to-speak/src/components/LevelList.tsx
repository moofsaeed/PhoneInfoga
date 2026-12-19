import Link from "next/link";
import { BookStatus, LessonStatus } from "@/components/LessonStatus";
import { Icon } from "@/components/ui/Icon";
import { LEVELS, type Lesson, type Level } from "@/lib/lesson-schema";
import { accessControlEnabled, isFreeLesson } from "@/lib/access";

export const LEVEL_NAMES: Record<Level, string> = {
  A2: "أساسي",
  B1: "متوسط",
  "B1+": "متوسط متقدّم",
  B2: "فوق المتوسط",
  "B2+": "فوق المتوسط المتقدّم",
  C1: "متقدّم",
};

/** The six levels, each with its two books and their lessons (progress shown per lesson). */
export function LevelList({ lessons }: { lessons: Lesson[] }) {
  const gated = accessControlEnabled();
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {LEVELS.map((level) => (
        <article key={level} className="card overflow-hidden" aria-labelledby={`level-${level}`}>
          <header className="flex items-baseline justify-between gap-2 border-b border-line bg-surface-2 px-5 py-3">
            <h3 id={`level-${level}`} className="scroll-mt-24 text-xl font-bold">
              <span className="en">{level}</span>
            </h3>
            <span className="text-sm text-muted">{LEVEL_NAMES[level]}</span>
          </header>
          <div className="divide-y divide-line">
            {([1, 2] as const).map((book) => {
              const items = lessons.filter((l) => l.level === level && l.book === book);
              return (
                <div key={book} className="px-5 py-2">
                  {items.length === 0 ? (
                    <div className="flex min-h-11 items-center justify-between">
                      <h4 className="text-sm font-semibold text-muted">الكتاب {book === 1 ? "الأول" : "الثاني"}</h4>
                      <span className="text-sm text-muted">قريبًا</span>
                    </div>
                  ) : (
                    <details className="group/book" open={level === LEVELS[0] && book === 1}>
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg [&::-webkit-details-marker]:hidden">
                        <span className="font-semibold">
                          الكتاب {book === 1 ? "الأول" : "الثاني"}
                          <span className="ms-2 text-sm font-normal text-muted">{lessonCountLabel(items.length)}</span>
                        </span>
                        <span className="flex items-center gap-2">
                          <BookStatus
                            lessons={items.map((l) => ({
                              id: l.id,
                              wordCount: l.words.length,
                            }))}
                          />
                          <Icon name="chevron" className="h-5 w-5 text-muted transition-transform group-open/book:rotate-180" />
                        </span>
                      </summary>
                      <ul className="mt-1 mb-2 space-y-2">
                        {items.map((l) => (
                          <li key={l.id}>
                            <Link
                              href={`/lesson/${l.id}`}
                              className="group flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 hover:border-ink"
                            >
                              <span className="min-w-0">
                                <span className="block font-semibold">
                                  <span className="text-muted">{l.order}. </span>
                                  {l.titleAr}
                                  {gated && isFreeLesson(l) && (
                                    <span className="ms-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-ink">
                                      مجاني
                                    </span>
                                  )}
                                </span>
                                <span className="en block truncate text-sm text-muted">{l.title}</span>
                              </span>
                              <LessonStatus lessonId={l.id} wordCount={l.words.length} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  );
}

/** Arabic count of lessons: درس واحد، درسان، ٣–١٠ دروس، ١١+ درسًا. */
function lessonCountLabel(n: number): string {
  if (n === 1) return "درس واحد";
  if (n === 2) return "درسان";
  if (n <= 10) return `${n} دروس`;
  return `${n} درسًا`;
}
