"use client";

import { useEffect } from "react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { activateAccountProgress, deactivateAccountProgress } from "@/lib/progress/account-sync";
import { getBrowserSupabase } from "@/lib/supabase/client";

/** Signed in: progress syncs with the account. Signed out: it stays on this device. Renders nothing. */
export function ProgressSync() {
  const user = useAuthUser();
  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (user === undefined || !supabase) return;
    if (user) void activateAccountProgress(supabase, user.id);
    else deactivateAccountProgress();
  }, [user]);
  return null;
}
