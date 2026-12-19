"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "./ui/Icon";

type Theme = "system" | "light" | "dark";
const KEY = "iqra-theme";
const listeners = new Set<() => void>();

function read(): Theme {
  const t = document.documentElement.getAttribute("data-theme");
  return t === "light" || t === "dark" ? t : "system";
}

function apply(t: Theme) {
  const root = document.documentElement;
  if (t === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", t);
  try {
    if (t === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, t);
  } catch {}
  listeners.forEach((l) => l());
}

const LABELS: Record<Theme, string> = { system: "حسب الجهاز", light: "فاتح", dark: "داكن" };
const NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };
const ICONS = { system: "auto", light: "sun", dark: "moon" } as const;

function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => "system" as Theme,
  );
}

export function ThemeToggle() {
  const theme = useTheme();
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={() => apply(NEXT[theme])}
      aria-label={`المظهر: ${LABELS[theme]}. اضغط للتبديل إلى ${LABELS[NEXT[theme]]}`}
    >
      <Icon name={ICONS[theme]} />
      <span className="hidden text-sm lg:inline">{LABELS[theme]}</span>
    </button>
  );
}

/** The three themes side by side, for the settings page. */
export function ThemePicker() {
  const theme = useTheme();
  return (
    <div role="radiogroup" aria-label="المظهر" className="flex flex-wrap gap-2">
      {(["system", "light", "dark"] as const).map((t) => (
        <button key={t} type="button" role="radio" aria-checked={theme === t} onClick={() => apply(t)} className={`btn ${theme === t ? "btn-primary" : "btn-secondary"}`}>
          <Icon name={ICONS[t]} />
          {LABELS[t]}
        </button>
      ))}
    </div>
  );
}
