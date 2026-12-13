import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

type Props = {
  lessonId: string;
  level: string;
  signedIn: boolean;
  freeLesson: { id: string; titleAr: string } | null;
};

/** Shown instead of the lesson when the learner's plan does not include it. */
export function LockedLesson({ lessonId, level, signedIn, freeLesson }: Props) {
  return (
    <section className="card overflow-hidden" aria-labelledby="locked-title">
      <div className="flex flex-col items-start gap-4 p-6 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-ink">
          <Icon name="lock" />
        </span>
        <div>
          <h2 id="locked-title" className="text-2xl font-bold">
            هذا الدرس ضمن الخطة الكاملة
          </h2>
          <p className="mt-2 max-w-xl text-muted">
            الخطة المجانية تفتح الدرس الأول من كل مستوى. افتح بقية دروس <span className="en inline font-semibold text-ink">{level}</span> أو
            السلسلة كلها لتكمل بالطريقة نفسها: نص، خمس كلمات، ثم كلام.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {signedIn ? (
            <Link href="/pricing" className="btn btn-primary">
              اعرض الخطط
              <Icon name="next" />
            </Link>
          ) : (
            <>
              <Link href={`/signin?next=${encodeURIComponent(`/lesson/${lessonId}`)}`} className="btn btn-primary">
                سجّل الدخول
                <Icon name="next" />
              </Link>
              <Link href="/pricing" className="btn btn-secondary">
                اعرض الخطط
              </Link>
            </>
          )}
        </div>
        {!signedIn && <p className="text-sm text-muted">اشتريت من قبل؟ سجّل الدخول بالبريد نفسه ويُفتح الدرس.</p>}
        {freeLesson && freeLesson.id !== lessonId && (
          <p className="text-sm">
            جرّب مجانًا:{" "}
            <Link href={`/lesson/${freeLesson.id}`} className="font-semibold underline underline-offset-4">
              {freeLesson.titleAr}
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
