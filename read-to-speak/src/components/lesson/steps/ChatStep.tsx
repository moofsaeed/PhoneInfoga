"use client";

import { useEffect, useRef, useState } from "react";
import { DictationField } from "@/components/ui/DictationField";
import { Icon } from "@/components/ui/Icon";
import { useTTS } from "@/hooks/use-tts";
import type { Lesson } from "@/lib/lesson-schema";
import type { ChatMessage } from "@/lib/progress/store";
import { countUses } from "@/lib/usage";
import { WordChips } from "../WordChips";

interface Props {
  lesson: Lesson;
  preview?: boolean;
  opening: string;
  saved: ChatMessage[];
  uses: Record<string, number>;
  onSave: (chat: ChatMessage[]) => void;
  onUses: (uses: Record<string, number>) => void;
}

const READ_ALOUD_KEY = "iqra-read-aloud";

/** Splits a partner reply into the "Correction:" line(s) and the rest. */
function splitReply(text: string): { corrections: string[]; body: string } {
  const corrections: string[] = [];
  const rest: string[] = [];
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*\**correction\**\s*:\s*(.*)$/i);
    if (m) corrections.push(m[1].trim());
    else rest.push(line);
  }
  return { corrections: corrections.filter(Boolean), body: rest.join("\n").trim() };
}

function Reply({ text, id }: { text: string; id: string }) {
  const tts = useTTS();
  const { corrections, body } = splitReply(text);
  const playing = tts.speakingId === id;
  return (
    <div className="space-y-2">
      {corrections.map((c, i) => (
        <p key={i} className="rounded-lg border-s-4 border-success bg-success-soft px-3 py-2">
          <span className="block text-xs font-semibold text-success" dir="rtl">
            تصحيح
          </span>
          <span className="en block">{c}</span>
        </p>
      ))}
      {body && <p className="en whitespace-pre-wrap">{body}</p>}
      {tts.supported && text.trim() && (
        <button
          type="button"
          className="btn btn-ghost btn-sm -ms-2"
          aria-pressed={playing}
          aria-label={playing ? "إيقاف القراءة" : "استمع إلى الرد"}
          onClick={() => (playing ? tts.stop() : tts.speak(text.replace(/^\s*correction\s*:/gim, ""), { id }))}
        >
          <Icon name={playing ? "stop" : "volume"} className="h-4 w-4" />
          <span className="text-sm">{playing ? "إيقاف" : "استمع"}</span>
        </button>
      )}
    </div>
  );
}

export function ChatStep({ lesson, preview = false, opening, saved, uses, onSave, onUses }: Props) {
  const tts = useTTS();
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [readAloud, setReadAloud] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(READ_ALOUD_KEY) === "1";
    } catch {
      return false;
    }
  });
  const abortRef = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const messages: ChatMessage[] = saved.length ? saved : [{ role: "assistant", content: opening }];
  const busy = streaming !== null;

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, streaming]);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy || listening) return;
    const next: ChatMessage[] = [...messages, { role: "user", content: text }];
    onSave(next);
    onUses(countUses(text, lesson.words));
    setDraft("");
    setError(null);
    setStreaming("");

    const controller = new AbortController();
    abortRef.current = controller;
    let reply = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lessonId: lesson.id, messages: next.slice(-20), wordUses: uses, ...(preview && { preview }) }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "تعذّر الوصول إلى شريك المحادثة. حاول مرة أخرى.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setStreaming(reply);
      }
      reply += decoder.decode();
      reply = reply.trim();
      if (reply) {
        onSave([...next, { role: "assistant", content: reply }]);
        if (readAloud) tts.speak(reply.replace(/^\s*correction\s*:/gim, ""), { id: `msg-${next.length}` });
      }
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e instanceof TypeError ? "لا يوجد اتصال بالخادم. تحقّق من الإنترنت." : (e as Error).message);
      // Keep any partial reply so the conversation is not lost.
      if (reply.trim()) onSave([...next, { role: "assistant", content: reply.trim() }]);
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStreaming(null);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-muted">
        تحدّث مع شريك الدراسة عن موضوع الدرس. سيصحّح أخطاءك في سطر «تصحيح»، وينهي كل رد بسؤال يدفعك لاستخدام الكلمة التي استخدمتها أقل.
      </p>

      <WordChips words={lesson.words} uses={uses} />

      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-label="المحادثة"
        className="max-h-[28rem] min-h-48 space-y-3 overflow-y-auto rounded-xl border border-line bg-surface-2 p-3"
      >
        {messages.map((m, i) =>
          m.role === "assistant" ? (
            <div key={i} className="me-8 rounded-2xl rounded-ss-sm bg-surface p-3 shadow-sm">
              <p className="mb-1 text-xs font-semibold text-muted">شريك الدراسة</p>
              <Reply text={m.content} id={`msg-${i}`} />
            </div>
          ) : (
            <div key={i} className="ms-8 rounded-2xl rounded-se-sm bg-ink p-3 text-ground">
              <p className="mb-1 text-xs font-semibold opacity-80">أنت</p>
              <p className="en whitespace-pre-wrap">{m.content}</p>
            </div>
          ),
        )}
        {busy && (
          <div className="me-8 rounded-2xl rounded-ss-sm bg-surface p-3 shadow-sm">
            <p className="mb-1 text-xs font-semibold text-muted">شريك الدراسة</p>
            {streaming ? <p className="en whitespace-pre-wrap">{streaming}</p> : <p className="text-muted">يكتب…</p>}
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2">
          {error}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="space-y-3"
      >
        <DictationField
          label="رسالتك بالإنجليزية"
          value={draft}
          onChange={setDraft}
          onListeningChange={setListening}
          onSubmitShortcut={send}
          placeholder="Type or speak your answer…"
          rows={3}
          disabled={busy}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-primary" disabled={busy || listening || !draft.trim()}>
            <Icon name="send" className="h-5 w-5 -scale-x-100" />
            {busy ? "ينتظر الرد…" : "أرسل"}
          </button>
          {busy && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => abortRef.current?.abort()}>
              إيقاف
            </button>
          )}
          {tts.supported && (
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[var(--ink)]"
                checked={readAloud}
                onChange={(e) => {
                  setReadAloud(e.target.checked);
                  try {
                    window.localStorage.setItem(READ_ALOUD_KEY, e.target.checked ? "1" : "0");
                  } catch {}
                  if (!e.target.checked) tts.stop();
                }}
              />
              اقرأ الردود بصوت عالٍ
            </label>
          )}
          {saved.length > 0 && !busy && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (window.confirm("بدء محادثة جديدة؟ ستُحذف المحادثة الحالية (تبقى مربعات الكلمات كما هي).")) onSave([]);
              }}
            >
              <Icon name="refresh" />
              محادثة جديدة
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
