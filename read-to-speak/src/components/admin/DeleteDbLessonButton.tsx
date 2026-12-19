"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteDbLessonAction } from "@/app/(app)/admin/actions";

export function DeleteDbLessonButton({ id, hasFile }: { id: string; hasFile: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm text-danger"
      disabled={pending}
      onClick={() => {
        const message = hasFile
          ? `حذف نسخة قاعدة البيانات من "${id}"؟ سيعود الدرس إلى نسخة الملف.`
          : `حذف الدرس "${id}" نهائيًا من قاعدة البيانات؟`;
        if (!window.confirm(message)) return;
        start(async () => {
          await deleteDbLessonAction(id);
          router.refresh();
        });
      }}
    >
      {pending ? "جارٍ الحذف…" : "حذف"}
    </button>
  );
}
