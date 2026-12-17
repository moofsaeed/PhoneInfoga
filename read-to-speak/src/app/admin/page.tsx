import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeleteDbLessonButton } from "@/components/admin/DeleteDbLessonButton";
import { getAdminLessons, requireAdminPage, type AdminLessonItem } from "@/lib/admin";

export const metadata: Metadata = { title: "الإدارة", robots: { index: false } };

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" aria-busy="true" />}>
      <LessonList />
    </Suspense>
  );
}

async function LessonList() {
  await requireAdminPage("/admin");
  const lessons = await getAdminLessons();
  const fromDb = lessons.filter((l) => l.db).length;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">إدارة الدروس</h1>
        <Link href="/admin/lessons/new" className="btn btn-primary">
          درس جديد
        </Link>
      </div>
      <p className="text-muted">
        {lessons.length} درسًا: {lessons.filter((l) => l.file).length} من ملفات المحتوى، و{fromDb} في قاعدة البيانات. الدرس المنشور في قاعدة
        البيانات يحلّ محلّ الملف الذي يحمل المعرّف نفسه.
      </p>
      <ul className="card divide-y divide-line">
        {lessons.map((l) => (
          <LessonRow key={l.id} lesson={l} />
        ))}
      </ul>
    </div>
  );
}

function LessonRow({ lesson: l }: { lesson: AdminLessonItem }) {
  const live = l.file || l.db?.status === "published";
  return (
    <li className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-semibold">
          <span className="en text-muted">
            {l.level} · {l.book} · {l.order}
          </span>{" "}
          {l.titleAr}
        </p>
        <p className="en truncate text-sm text-muted">{l.id}</p>
        <p className="mt-1 flex flex-wrap gap-1.5 text-xs font-semibold">
          {l.file && <Badge>ملف</Badge>}
          {l.db && <Badge tone={l.db.status === "published" ? "success" : "accent"}>{l.db.status === "published" ? "منشور (قاعدة البيانات)" : "مسودة"}</Badge>}
          {l.file && l.db?.status === "published" && <Badge>يحلّ محلّ الملف</Badge>}
          {l.db && !l.db.valid && <Badge tone="danger">غير صالح</Badge>}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/admin/lessons/${l.id}/preview`} className="btn btn-secondary btn-sm">
          معاينة
        </Link>
        <Link href={`/admin/lessons/${l.id}`} className="btn btn-secondary btn-sm">
          تحرير
        </Link>
        {live && (
          <Link href={`/lesson/${l.id}`} className="btn btn-ghost btn-sm">
            الصفحة
          </Link>
        )}
        {l.db && <DeleteDbLessonButton id={l.id} hasFile={l.file} />}
      </div>
    </li>
  );
}

function Badge({ children, tone }: { children: React.ReactNode; tone?: "success" | "accent" | "danger" }) {
  const cls = tone === "success" ? "bg-success-soft" : tone === "accent" ? "bg-accent-soft" : tone === "danger" ? "bg-danger-soft" : "bg-surface-2";
  return <span className={`rounded-full px-2 py-0.5 text-ink ${cls}`}>{children}</span>;
}
