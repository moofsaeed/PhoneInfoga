import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { getEditableLesson, requireAdminPage } from "@/lib/admin";
import { chatOpening } from "@/lib/ai/prompts";
import { LessonSchema } from "@/lib/lesson-schema";

export const metadata: Metadata = { title: "معاينة درس", robots: { index: false } };

export default function PreviewLessonPage({ params }: PageProps<"/admin/lessons/[id]/preview">) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" aria-busy="true" />}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: { params: PageProps<"/admin/lessons/[id]/preview">["params"] }) {
  const { id } = await params;
  await requireAdminPage(`/admin/lessons/${id}/preview`);
  const editable = await getEditableLesson(id);
  if (!editable) notFound();
  const parsed = LessonSchema.safeParse(editable.data);
  return (
    <div className="space-y-6">
      <div>
        <p className="rounded-xl bg-accent-soft p-3 text-sm font-semibold">
          معاينة للمشرف ({editable.status === "draft" ? "مسودة" : editable.status === "published" ? "منشور" : "ملف"}).{" "}
          <Link href={`/admin/lessons/${id}`} className="underline underline-offset-4">
            العودة إلى التحرير
          </Link>
        </p>
        {parsed.success && (
          <>
            <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{parsed.data.titleAr}</h1>
            <p className="en mt-1 text-lg text-muted">{parsed.data.title}</p>
          </>
        )}
      </div>
      {parsed.success ? (
        <LessonPlayer lesson={parsed.data} next={null} chatOpening={chatOpening(parsed.data)} preview />
      ) : (
        <p className="card p-5">هذا الدرس غير صالح بعد. صحّح JSON في صفحة التحرير.</p>
      )}
    </div>
  );
}
