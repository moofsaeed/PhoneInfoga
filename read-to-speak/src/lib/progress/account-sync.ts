"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { localStorageAdapter, setProgressStorage } from "./store";
import { createAccountProgressStorage, userCacheKey, type AccountProgressStorage } from "./supabase-storage";

/** Switches the progress store between this device (signed out) and the account (signed in). */
let active: { userId: string; storage: AccountProgressStorage } | null = null;

export function activateAccountProgress(supabase: SupabaseClient, userId: string): Promise<void> {
  if (active?.userId === userId) return active.storage.ready;
  active?.storage.dispose();
  const storage = createAccountProgressStorage(supabase, userId);
  active = { userId, storage };
  setProgressStorage(storage);
  return storage.ready.then(() => {
    // Re-register so every reader, subscribed or not, sees the merged account copy.
    if (active?.storage === storage) setProgressStorage(storage);
  });
}

/** Uploads anything still waiting (call before signing out). */
export async function flushAccountProgress(): Promise<void> {
  await active?.storage.flush();
}

/** Back to device-only progress. The account's cached copy is removed from this device. */
export function deactivateAccountProgress(): void {
  if (!active) return;
  const { userId, storage } = active;
  storage.dispose();
  active = null;
  try {
    window.localStorage.removeItem(userCacheKey(userId));
  } catch {
    /* ignore */
  }
  setProgressStorage(localStorageAdapter);
}
