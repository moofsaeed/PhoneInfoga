"use client";

import { RATES, setSpeechRate, useTTS } from "@/hooks/use-tts";

export function RateControl() {
  const tts = useTTS();
  if (!tts.supported) {
    return <p className="text-sm text-muted">القراءة الصوتية غير مدعومة في هذا المتصفح.</p>;
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span id="rate-label" className="text-sm font-semibold">
        سرعة الصوت
      </span>
      <div role="group" aria-labelledby="rate-label" className="flex gap-1" dir="ltr">
        {RATES.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={tts.rate === r}
            onClick={() => setSpeechRate(r)}
            className={`btn btn-sm en px-2 ${tts.rate === r ? "btn-primary" : "btn-secondary"}`}
          >
            {r}×
          </button>
        ))}
      </div>
      {tts.voiceName && (
        <span className="en truncate text-xs text-muted" title="الصوت المستخدم">
          {tts.voiceName}
        </span>
      )}
    </div>
  );
}
