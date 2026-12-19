import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { isFreeLesson } from "@/lib/access";
import { LEVEL_NAMES } from "@/lib/level-names";
import { LEVELS } from "@/lib/lesson-schema";
import { getAllLessons } from "@/lib/lessons";

export const metadata: Metadata = {
  title: "دروس مجانية",
  description: "درس كامل مجاني في كل مستوى، بخطواته الست: استمع، ردّد، اقرأ، الكلمات، تكلّم، حادث.",
};

export default async function FreeLessonsPage() {
  const lessons = await getAllLessons();
  const free = LEVELS.map((level) => lessons.find((l) => l.level === level && isFreeLesson(l))).filter((l) => l !== undefined);
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="بلا تسجيل" title="درس مجاني في كل مستوى">
        الدرس الأول من كل مستوى مفتوح للجميع بكل خطواته. جرّب الطريقة قبل أن تقرّر.
      </PageHeader>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {free.map((l) => (
          <li key={l.id}>
            <Link href={`/lesson/${l.id}`} className="card flex h-full flex-col gap-3 p-5 hover:border-line-strong">
              <span className="flex items-center justify-between gap-2">
                <span className="badge badge-accent">
                  <span className="en">{l.level}</span>
                </span>
                <span className="text-sm text-muted">{LEVEL_NAMES[l.level]}</span>
              </span>
              <span className="text-lg font-bold">{l.titleAr}</span>
              <span className="en text-sm text-muted">{l.title}</span>
              <span className="mt-auto flex items-center justify-between text-sm text-muted">
                <span>
                  <span className="en">{l.words.length}</span> كلمات جديدة
                </span>
                <Icon name="next" className="text-accent-strong" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-muted">
        لا تعرف من أين تبدأ؟{" "}
        <Link href="/placement" className="font-semibold text-accent-strong underline-offset-4 hover:underline">
          اختبار تحديد المستوى
        </Link>{" "}
        اختياري ويقترح عليك المستوى المناسب.
      </p>
    </div>
  );
}
