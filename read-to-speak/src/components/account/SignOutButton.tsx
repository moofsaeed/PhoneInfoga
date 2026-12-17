"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deactivateAccountProgress, flushAccountProgress } from "@/lib/progress/account-sync";
import { getBrowserSupabase } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    setBusy(true);
    const uploaded = await flushAccountProgress();
    if (
      !uploaded &&
      !window.confirm("بعض تقدّمك لم يُرفع إلى حسابك بعد (تحقّق من الاتصال). سيبقى محفوظًا على هذا الجهاز ويُرفع عند دخولك مرة أخرى. هل تريد الخروج الآن؟")
    ) {
      setBusy(false);
      return;
    }
    await supabase.auth.signOut();
    deactivateAccountProgress();
    router.replace("/");
    router.refresh();
  }
  return (
    <button type="button" className="btn btn-secondary" onClick={signOut} disabled={busy}>
      {busy ? "جارٍ الخروج…" : "تسجيل الخروج"}
    </button>
  );
}
