"use client";

import { useId, useRef, useState } from "react";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { Icon } from "./Icon";

interface Props {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  disabled?: boolean;
  onListeningChange?: (listening: boolean) => void;
  /** Ctrl/Cmd + Enter */
  onSubmitShortcut?: () => void;
}

function join(a: string, b: string) {
  return [a.trim(), b.trim()].filter(Boolean).join(" ");
}

/**
 * English answer box: type, or tap the mic and speak (Web Speech API, continuous, live interim text).
 * The mic button is hidden when the browser has no speech recognition, leaving the text box.
 */
export function DictationField({ value, onChange, label, placeholder, rows = 4, maxLength = 2000, disabled, onListeningChange, onSubmitShortcut }: Props) {
  const id = useId();
  // While dictating, `session.base` holds the text that was in the box before the mic started.
  // The ref mirrors the state for use inside the recognition callback (outside render).
  const [session, setSession] = useState<{ base: string } | null>(null);
  const sessionRef = useRef<{ base: string } | null>(null);
  const stt = useSpeechRecognition("en-US", (finalText) => {
    const current = sessionRef.current;
    sessionRef.current = null;
    if (current) onChange(join(current.base, finalText).slice(0, maxLength));
    setSession(null);
    onListeningChange?.(false);
  });

  const shown = session ? join(session.base, stt.transcript) : value;

  const toggle = () => {
    if (session) {
      stt.stop();
      return;
    }
    stt.reset();
    sessionRef.current = { base: value };
    setSession(sessionRef.current);
    onListeningChange?.(true);
    stt.start();
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        className="field en resize-y"
        dir="ltr"
        lang="en"
        rows={rows}
        maxLength={maxLength}
        value={shown}
        placeholder={placeholder}
        readOnly={session !== null}
        disabled={disabled}
        spellCheck
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && onSubmitShortcut) {
            e.preventDefault();
            onSubmitShortcut();
          }
        }}
        aria-describedby={`${id}-hint`}
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {stt.supported && (
          <button
            type="button"
            onClick={toggle}
            disabled={disabled}
            aria-pressed={session !== null}
            className={`btn ${session ? "btn-primary" : "btn-secondary"}`}
          >
            <Icon name={session ? "stop" : "mic"} />
            {session ? "إيقاف التسجيل" : "تحدّث بالميكروفون"}
          </button>
        )}
        <p id={`${id}-hint`} className="text-sm text-muted" aria-live="polite">
          {session && stt.listening
            ? "أستمع إليك الآن… تكلّم بالإنجليزية ثم اضغط «إيقاف التسجيل»."
            : session
              ? "جارٍ تشغيل الميكروفون…"
              : stt.supported
                ? "اكتب إجابتك أو اضغط زر الميكروفون وتحدّث."
                : "متصفحك لا يدعم التعرّف على الكلام، اكتب إجابتك هنا."}
        </p>
      </div>
      {stt.error && (
        <p role="alert" className="mt-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-ink">
          {stt.error}
        </p>
      )}
    </div>
  );
}
