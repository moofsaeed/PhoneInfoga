import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LessonEditor } from "@/components/admin/LessonEditor";
import { requireAdminPage } from "@/lib/admin";

export const metadata: Metadata = { title: "درس جديد", robots: { index: false } };
// Generation can take a few minutes with retries.
export const maxDuration = 300;

export default function NewLessonPage() {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" aria-busy="true" />}>
      <Editor />
    </Suspense>
  );
}

async function Editor() {
  await requireAdminPage("/admin/lessons/new");
  return (
    <div className="space-y-6">
      <nav className="text-sm text-muted">
        <Link href="/admin" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          إدارة الدروس
        </Link>
      </nav>
      <h1 className="text-3xl font-bold">درس جديد</h1>
      <LessonEditor initialJson="" status={null} generator />
    </div>
  );
}
