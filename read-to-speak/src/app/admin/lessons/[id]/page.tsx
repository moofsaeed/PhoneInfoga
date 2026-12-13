import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonEditor } from "@/components/admin/LessonEditor";
import { getEditableLesson, requireAdminPage } from "@/lib/admin";

export const metadata: Metadata = { title: "تحرير درس", robots: { index: false } };

export default function EditLessonPage({ params }: PageProps<"/admin/lessons/[id]">) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" aria-busy="true" />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: PageProps<"/admin/lessons/[id]">["params"] }) {
  const { id } = await params;
  await requireAdminPage(`/admin/lessons/${id}`);
  const lesson = await getEditableLesson(id);
  if (!lesson) notFound();
  return (
    <div className="space-y-6">
      <nav className="text-sm text-muted">
        <Link href="/admin" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          إدارة الدروس
        </Link>
      </nav>
      <div>
        <h1 className="text-3xl font-bold">تحرير درس</h1>
        <p className="en mt-1 text-muted">{id}</p>
        {lesson.file && (
          <p className="mt-2 text-sm text-muted">
            لهذا الدرس ملف في content/lessons. ما تحفظه هنا يُخزَّن في قاعدة البيانات، وحين يُنشر يحلّ محلّ الملف على الموقع.
          </p>
        )}
      </div>
      <LessonEditor initialJson={JSON.stringify(lesson.data, null, 2)} status={lesson.status} generator={false} />
    </div>
  );
}
