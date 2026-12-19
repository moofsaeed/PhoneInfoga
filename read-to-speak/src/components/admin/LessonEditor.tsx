"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { generateLessonAction, saveLessonAction } from "@/app/(app)/admin/actions";
import { LEVELS, LessonSchema } from "@/lib/lesson-schema";

type Props = {
  /** Lesson JSON to start from (empty for a new lesson). */
  initialJson: string;
  /** Current database status, or null when only a file (or nothing) exists. */
  status: "draft" | "published" | null;
  /** Show the generator form (new lessons). */
  generator: boolean;
};

function validate(json: string): { id?: string; errors: string[] } {
  if (!json.trim()) return { errors: [] };
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (e) {
    return { errors: [`JSON غير صالح: ${e instanceof Error ? e.message : String(e)}`] };
  }
  const parsed = LessonSchema.safeParse(raw);
  if (parsed.success) return { id: parsed.data.id, errors: [] };
  const id = typeof (raw as { id?: unknown })?.id === "string" ? (raw as { id: string }).id : undefined;
  return { id, errors: parsed.error.issues.map((i) => `${i.path.join(".") || "(الدرس)"}: ${i.message}`) };
}

export function LessonEditor({ initialJson, status: initialStatus, generator }: Props) {
  const router = useRouter();
  const [json, setJson] = useState(initialJson);
  const [status, setStatus] = useState(initialStatus);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const [generating, startGenerate] = useTransition();
  const [saving, startSave] = useTransition();
  const check = useMemo(() => validate(json), [json]);

  function onGenerate(form: FormData) {
    setMessage(null);
    setServerErrors([]);
    const order = Number(form.get("order"));
    startGenerate(async () => {
      const res = await generateLessonAction({
        level: String(form.get("level")) as (typeof LEVELS)[number],
        book: Number(form.get("book")) === 2 ? 2 : 1,
        title: String(form.get("title") ?? ""),
        topic: String(form.get("topic") ?? "") || undefined,
        order: Number.isInteger(order) && order > 0 ? order : undefined,
        id: String(form.get("id") ?? "").trim() || undefined,
      });
      if (res.ok) {
        setJson(res.json);
        setMessage({ kind: "ok", text: "وُلّد الدرس. راجع النص والمعاني العربية، ثم احفظه مسودة أو انشره." });
      } else setMessage({ kind: "error", text: res.error });
    });
  }

  function save(next: "draft" | "published") {
    setMessage(null);
    setServerErrors([]);
    startSave(async () => {
      const res = await saveLessonAction(json, next);
      if (!res.ok) {
        setServerErrors(res.errors);
        setMessage({ kind: "error", text: "لم يُحفظ الدرس." });
        return;
      }
      setStatus(res.status);
      setMessage({ kind: "ok", text: res.status === "published" ? "نُشر الدرس، وصار ظاهرًا في قائمة الدروس." : "حُفظت المسودة. لا يراها المتعلّمون." });
      if (generator) router.replace(`/admin/lessons/${res.id}`);
      else router.refresh();
    });
  }

  const busy = generating || saving;
  const errors = serverErrors.length ? serverErrors : check.errors;

  return (
    <div className="space-y-6">
      {generator && (
        <form action={onGenerate} className="card grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="text-xl font-bold sm:col-span-2">توليد درس بالذكاء الاصطناعي</h2>
          <label className="space-y-1">
            <span className="block font-semibold">المستوى</span>
            <select name="level" className="field en" defaultValue="A2">
              {LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="block font-semibold">الكتاب</span>
            <select name="book" className="field" defaultValue="1">
              <option value="1">الأول</option>
              <option value="2">الثاني</option>
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="block font-semibold">العنوان (بالإنجليزية)</span>
            <input name="title" required minLength={3} maxLength={90} dir="ltr" className="field en" placeholder="At the Doctor's" />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="block font-semibold">الموضوع أو ملاحظات (اختياري)</span>
            <textarea name="topic" rows={2} maxLength={500} dir="auto" className="field" placeholder="Booking an appointment, describing symptoms" />
          </label>
          <label className="space-y-1">
            <span className="block font-semibold">رقم الدرس (اختياري)</span>
            <input name="order" type="number" min={1} max={99} dir="ltr" className="field en" placeholder="التالي تلقائيًا" />
          </label>
          <label className="space-y-1">
            <span className="block font-semibold">المعرّف (اختياري)</span>
            <input name="id" dir="ltr" maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" className="field en" placeholder="a2-at-the-doctors" />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {generating ? "جارٍ التوليد… (قد يستغرق دقيقة)" : "ولّد الدرس"}
            </button>
          </div>
        </form>
      )}

      <section className="card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">
            JSON الدرس
          </h2>
          <span className="text-sm text-muted">
            الحالة: {status === "published" ? "منشور" : status === "draft" ? "مسودة" : "غير محفوظ في قاعدة البيانات"}
          </span>
        </div>
        <label htmlFor="lesson-json" className="sr-only">
          JSON الدرس
        </label>
        <textarea
          id="lesson-json"
          dir="ltr"
          spellCheck={false}
          className="field en min-h-[28rem] font-mono text-sm"
          value={json}
          onChange={(e) => {
            setJson(e.target.value);
            setServerErrors([]);
          }}
          placeholder={generator ? "ولّد درسًا أو الصق JSON هنا" : ""}
        />
        <div aria-live="polite">
          {json.trim() && errors.length === 0 && <p className="text-sm font-semibold text-success">✓ الدرس صالح (LessonSchema).</p>}
          {errors.length > 0 && (
            <ul className="space-y-1 rounded-xl bg-danger-soft p-3 text-sm" role="alert">
              {errors.slice(0, 12).map((e) => (
                <li key={e} className="en">
                  {e}
                </li>
              ))}
            </ul>
          )}
          {message && (
            <p role="status" className={`mt-2 rounded-xl p-3 text-sm ${message.kind === "ok" ? "bg-success-soft" : "bg-danger-soft"}`}>
              {message.text}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary" disabled={busy || !json.trim() || check.errors.length > 0} onClick={() => save("draft")}>
            {status === "published" ? "أعِده مسودة" : "احفظ مسودة"}
          </button>
          <button type="button" className="btn btn-primary" disabled={busy || !json.trim() || check.errors.length > 0} onClick={() => save("published")}>
            {status === "published" ? "احفظ وانشر" : "انشر"}
          </button>
          {status && check.id && (
            <Link href={`/admin/lessons/${check.id}/preview`} className="btn btn-ghost">
              معاينة
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
