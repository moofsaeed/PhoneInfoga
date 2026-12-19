"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { normalizeCode } from "@/lib/supabase/auth-code";
import { GOOGLE_SIGN_IN_ENABLED, safeNextPath } from "@/lib/supabase/config";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; email: string } | { kind: "error"; message: string };
type CodeStatus = { kind: "idle" } | { kind: "checking" } | { kind: "error"; message: string };

export function SignInForm() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"), "/dashboard");
  const linkFailed = params.get("error") === "1";
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [code, setCode] = useState("");
  const [codeStatus, setCodeStatus] = useState<CodeStatus>({ kind: "idle" });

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
    setCode("");
    setCodeStatus({ kind: "idle" });
    setStatus({ kind: "sent", email: address });
  }

  /** The code in the email works in any browser, unlike the link, which needs the browser that asked for it. */
  async function checkCode(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getBrowserSupabase();
    const token = normalizeCode(code);
    if (!supabase || status.kind !== "sent") return;
    if (token.length < 6) {
      setCodeStatus({ kind: "error", message: "اكتب الرمز كاملًا كما وصلك في البريد." });
      return;
    }
    setCodeStatus({ kind: "checking" });
    const { error } = await supabase.auth.verifyOtp({ email: status.email, token, type: "email" });
    if (error) {
      console.error(`[auth] ${error.code ?? error.status}: ${error.message}`);
      setCodeStatus({ kind: "error", message: codeErrorMessage(error.code, error.status) });
      return;
    }
    // A full load, so the server sees the new session cookie everywhere.
    window.location.assign(next);
  }

  async function google() {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callbackUrl() } });
    if (error) setStatus({ kind: "error", message: "تعذّر الدخول عبر Google الآن. جرّب الرابط على بريدك." });
  }

  if (status.kind === "sent") {
    const checking = codeStatus.kind === "checking";
    return (
      <div className="card space-y-4 p-5">
        <div role="status">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
              <Icon name="mail" />
            </span>
            <h2 className="text-xl font-bold">افتح بريدك</h2>
          </div>
          <p className="mt-3">
            أرسلنا رسالة الدخول إلى <span className="en inline font-semibold">{status.email}</span>. فيها رمز من ٦ أرقام ورابط.
          </p>
        </div>
        <form onSubmit={checkCode} className="space-y-3">
          <label htmlFor="code" className="block font-semibold">
            اكتب الرمز هنا
          </label>
          <input
            id="code"
            name="code"
            required
            autoComplete="one-time-code"
            inputMode="numeric"
            dir="ltr"
            maxLength={12}
            className="field en text-center text-2xl tracking-[0.4em]"
            placeholder="••••••"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-describedby="code-help"
          />
          <button type="submit" className="btn btn-primary w-full" disabled={checking}>
            {checking ? "جارٍ التحقق…" : "ادخل بالرمز"}
          </button>
          <p id="code-help" className="text-sm text-muted">
            الرمز يعمل في أي متصفح. أما الرابط فافتحه من هذا المتصفح نفسه.
          </p>
          {codeStatus.kind === "error" && (
            <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm">
              {codeStatus.message}
            </p>
          )}
        </form>
        <p className="text-sm text-muted">لم تصل الرسالة؟ انظر في مجلد الرسائل غير المرغوبة، أو أعد الإرسال بعد دقيقة.</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStatus({ kind: "idle" })}>
          أعد الإرسال أو استخدم بريدًا آخر
        </button>
      </div>
    );
  }

  return (
    <div className="card space-y-5 p-5">
      {linkFailed && status.kind === "idle" && (
        <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm">
          لم ينجح الرابط: ربما انتهت صلاحيته، أو فُتح في متصفح غير الذي طلبته منه. اطلب رسالة جديدة وادخل بالرمز.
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
          {status.kind === "sending" ? "جارٍ الإرسال…" : "أرسل لي رمز الدخول"}
        </button>
        <p className="text-sm text-muted">بلا كلمة مرور: نرسل لك رمزًا من ٦ أرقام ورابطًا، واختر الأسهل لك.</p>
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
  return `تعذّر إرسال رسالة الدخول الآن. حاول مرة أخرى بعد قليل.${tag}`;
}

/** Arabic message for a code that was not accepted. */
function codeErrorMessage(code: string | undefined, status: number | undefined): string {
  const tag = code ? ` (${code})` : status ? ` (${status})` : "";
  if (code === "over_request_rate_limit" || status === 429) return `محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.${tag}`;
  if (code === "otp_expired" || code === "invalid_credentials" || status === 403 || status === 400)
    return `الرمز غير صحيح أو انتهت صلاحيته. تأكد منه، أو اطلب رسالة جديدة واستخدم أحدث رمز.${tag}`;
  return `تعذّر التحقق من الرمز الآن. حاول مرة أخرى بعد قليل.${tag}`;
}
