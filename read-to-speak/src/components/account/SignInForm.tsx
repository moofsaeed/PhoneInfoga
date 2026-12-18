"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { GOOGLE_SIGN_IN_ENABLED, safeNextPath } from "@/lib/supabase/config";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; email: string } | { kind: "error"; message: string };

export function SignInForm() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const linkFailed = params.get("error") === "1";
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const callbackUrl = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getBrowserSupabase();
    const address = email.trim();
    if (!supabase || !address) return;
    setStatus({ kind: "sending" });
    const { error } = await supabase.auth.signInWithOtp({ email: address, options: { emailRedirectTo: callbackUrl() } });
    if (error) {
      console.error(`[auth] ${error.code ?? error.status}: ${error.message}`);
      setStatus({ kind: "error", message: signInErrorMessage(error.code, error.status) });
      return;
    }
    setStatus({ kind: "sent", email: address });
  }

  async function google() {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callbackUrl() } });
    if (error) setStatus({ kind: "error", message: "تعذّر الدخول عبر Google الآن. جرّب الرابط على بريدك." });
  }

  if (status.kind === "sent") {
    return (
      <div className="card p-5" role="status">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
            <Icon name="mail" />
          </span>
          <h2 className="text-xl font-bold">افتح بريدك</h2>
        </div>
        <p className="mt-3">
          أرسلنا رابط الدخول إلى <span className="en inline font-semibold">{status.email}</span>. افتحه من هذا المتصفح نفسه.
        </p>
        <p className="mt-2 text-sm text-muted">لم يصل؟ انظر في مجلد الرسائل غير المرغوبة، أو أعد الإرسال بعد دقيقة.</p>
        <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => setStatus({ kind: "idle" })}>
          استخدم بريدًا آخر
        </button>
      </div>
    );
  }

  return (
    <div className="card space-y-5 p-5">
      {linkFailed && status.kind === "idle" && (
        <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm">
          انتهت صلاحية الرابط أو استُخدم من قبل. اطلب رابطًا جديدًا.
        </p>
      )}
      <form onSubmit={sendLink} className="space-y-3">
        <label htmlFor="email" className="block font-semibold">
          بريدك الإلكتروني
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          dir="ltr"
          className="field en"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="btn btn-primary w-full" disabled={status.kind === "sending"}>
          <Icon name="mail" />
          {status.kind === "sending" ? "جارٍ الإرسال…" : "أرسل لي رابط الدخول"}
        </button>
        <p className="text-sm text-muted">بلا كلمة مرور: نرسل لك رابطًا تضغطه فتدخل.</p>
      </form>
      {GOOGLE_SIGN_IN_ENABLED && (
        <>
          <div className="flex items-center gap-3 text-sm text-muted" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            أو
            <span className="h-px flex-1 bg-line" />
          </div>
          <button type="button" className="btn btn-secondary w-full" onClick={google}>
            <GoogleMark />
            المتابعة باستخدام Google
          </button>
        </>
      )}
      {status.kind === "error" && (
        <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm">
          {status.message}
        </p>
      )}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2.1v2.8A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.7 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.6 2.8C6.6 7.4 9.1 5.4 12 5.4z" />
    </svg>
  );
}

/** Arabic message for a failed magic-link request. The code is shown so a site owner can find the cause. */
function signInErrorMessage(code: string | undefined, status: number | undefined): string {
  const tag = code ? ` (${code})` : status ? ` (${status})` : "";
  switch (code) {
    case "over_email_send_rate_limit":
      return `أُرسلت روابط كثيرة في وقت قصير. حاول مرة أخرى بعد ساعة تقريبًا.${tag}`;
    case "email_address_invalid":
    case "validation_failed":
      return `هذا البريد غير صحيح. تأكد من كتابته وحاول مرة أخرى.${tag}`;
    case "email_address_not_authorized":
      return `لا يستطيع الموقع إرسال رسائل إلى هذا البريد بعد. حاول لاحقًا أو تواصل معنا.${tag}`;
    case "signup_disabled":
    case "otp_disabled":
    case "email_provider_disabled":
      return `الدخول بالبريد غير مفعّل حاليًا.${tag}`;
  }
  if (status === 429) return `أُرسلت روابط كثيرة. انتظر قليلًا ثم حاول مرة أخرى.${tag}`;
  return `تعذّر إرسال الرابط الآن. حاول مرة أخرى بعد قليل.${tag}`;
}
