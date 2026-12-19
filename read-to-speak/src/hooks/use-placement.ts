"use client";

import { useSyncExternalStore } from "react";
import { parseResult, type PlacementResult } from "@/lib/placement/engine";

/** The latest placement result, kept on this device (the test is optional and needs no account). */
const KEY = "iqra-placement";
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: PlacementResult | null = null;

function read(): PlacementResult | null {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cached;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseResult(raw);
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

export function usePlacement(): PlacementResult | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function savePlacement(result: PlacementResult | null) {
  try {
    if (result) window.localStorage.setItem(KEY, JSON.stringify(result));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* private mode: the result lasts for this visit only */
    cachedRaw = result ? JSON.stringify(result) : null;
    cached = result;
  }
  for (const l of listeners) l();
}
