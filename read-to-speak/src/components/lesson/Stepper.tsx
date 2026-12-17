"use client";

import { Icon } from "@/components/ui/Icon";
import { METHOD } from "@/lib/method";
import type { StepId } from "@/lib/progress/store";

interface Props {
  current: number;
  done: Partial<Record<StepId, boolean>>;
  onSelect: (index: number) => void;
}

export function Stepper({ current, done, onSelect }: Props) {
  return (
    <nav aria-label="خطوات الدرس">
      <ol className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {METHOD.map((step, i) => {
          const isDone = !!done[step.id];
          const isCurrent = i === current;
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`الخطوة ${i + 1}: ${step.title}${isDone ? " (منجزة)" : ""}`}
                className={`flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-xl border-2 px-1 py-2 text-center transition-colors ${
                  isCurrent ? "border-ink bg-surface" : isDone ? "border-success bg-success-soft" : "border-line bg-surface/60 hover:border-ink"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`en flex h-7 w-7 items-center justify-center rounded-full font-display text-sm font-bold ${
                    isDone ? "bg-success text-surface" : isCurrent ? "bg-accent text-accent-ink" : "bg-surface-2 text-ink"
                  }`}
                >
                  {isDone ? <Icon name="check" className="h-4 w-4" /> : i + 1}
                </span>
                <span aria-hidden="true" className="text-[0.72rem] font-semibold leading-tight sm:text-sm">
                  {step.short}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
