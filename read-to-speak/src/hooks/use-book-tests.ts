"use client";

import { useSyncExternalStore } from "react";
import { parseRecords, recordAttempt, type BookTestRecords } from "@/lib/book-test/build";

/** End-of-book test results, kept on this device. */
const KEY = "iqra-book-tests";
const EMPTY: BookTestRecords = {};
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: BookTestRecords = EMPTY;

function read(): BookTestRecords {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cached;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseRecords(raw);
  }
  return cached;
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) l();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useBookTests(): BookTestRecords {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function saveBookTestAttempt(key: string, percent: number) {
  const next = recordAttempt(read(), key, percent, new Date().toISOString().slice(0, 10));
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    /* private mode: the result lasts for this visit only */
  }
  cachedRaw = raw;
  cached = next;
  for (const l of listeners) l();
}
