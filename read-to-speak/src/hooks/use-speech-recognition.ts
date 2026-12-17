"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

function getCtor(): AppSpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

const noop = () => () => {};

const ERROR_MESSAGES: Record<string, string> = {
  "not-allowed": "لم يُسمح باستخدام الميكروفون. فعّل الإذن من إعدادات المتصفح، أو اكتب إجابتك.",
  "service-not-allowed": "التعرّف على الكلام غير متاح في هذا المتصفح. اكتب إجابتك بدلًا من ذلك.",
  "audio-capture": "لم يُعثر على ميكروفون. تأكّد من توصيله أو اكتب إجابتك.",
  network: "التعرّف على الكلام يحتاج اتصالًا بالإنترنت. تحقّق من الاتصال وحاول مجددًا.",
  "language-not-supported": "اللغة الإنجليزية غير مدعومة للتعرّف على الكلام في هذا الجهاز.",
};

/**
 * Speech-to-text with the browser Web Speech API (continuous, interim results).
 * `supported` is false on the server and in browsers without the API; hide mic UI then.
 */
export function useSpeechRecognition(lang = "en-US", onEnd?: (finalText: string) => void) {
  const supported = useSyncExternalStore(noop, () => getCtor() !== null, () => false);
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recRef = useRef<AppSpeechRecognition | null>(null);
  const wantRef = useRef(false);
  const committedRef = useRef("");
  const restartsRef = useRef(0);
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  });

  const stop = useCallback(() => {
    wantRef.current = false;
    recRef.current?.stop();
  }, []);

  const reset = useCallback(() => {
    committedRef.current = "";
    setFinalText("");
    setInterim("");
    setError(null);
  }, []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) return;
    recRef.current?.abort();
    setError(null);
    wantRef.current = true;
    restartsRef.current = 0;

    // Android Chrome repeats phrases in continuous mode, so restart single-shot sessions instead.
    const android = /android/i.test(navigator.userAgent);

    const launch = () => {
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = !android;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      let sessionFinal = "";

      rec.onstart = () => setListening(true);
      rec.onresult = (event) => {
        let interimText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0]?.transcript ?? "";
          if (result.isFinal) sessionFinal += (sessionFinal ? " " : "") + transcript.trim();
          else interimText += transcript;
        }
        const committed = [committedRef.current, sessionFinal].filter(Boolean).join(" ");
        setFinalText(committed);
        setInterim(interimText.trim());
      };
      rec.onerror = (event) => {
        if (event.error === "no-speech" || event.error === "aborted") return;
        wantRef.current = false;
        setError(ERROR_MESSAGES[event.error] ?? "حدث خطأ في التعرّف على الكلام. حاول مرة أخرى.");
      };
      rec.onend = () => {
        committedRef.current = [committedRef.current, sessionFinal].filter(Boolean).join(" ");
        setInterim("");
        if (wantRef.current && restartsRef.current < 30) {
          restartsRef.current++;
          try {
            launch();
            return;
          } catch {
            // fall through and stop
          }
        }
        wantRef.current = false;
        recRef.current = null;
        setListening(false);
        onEndRef.current?.(committedRef.current);
      };
      recRef.current = rec;
      rec.start();
    };

    try {
      launch();
    } catch {
      wantRef.current = false;
      setError("تعذّر تشغيل الميكروفون. حاول مرة أخرى.");
      onEndRef.current?.(committedRef.current);
    }
  }, [lang]);

  useEffect(
    () => () => {
      wantRef.current = false;
      recRef.current?.abort();
    },
    [],
  );

  const transcript = [finalText, interim].filter(Boolean).join(" ");
  return { supported, listening, finalText, interim, transcript, error, start, stop, reset };
}
