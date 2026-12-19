import type { Level } from "./lesson-schema";

/** Arabic names of the levels, shown next to the CEFR codes. */
export const LEVEL_NAMES: Record<Level, string> = {
  "Pre-A1": "تمهيدي",
  A1: "مبتدئ",
  A2: "أساسي",
  B1: "متوسط",
  "B1+": "متوسط متقدّم",
  B2: "فوق المتوسط",
  "B2+": "فوق المتوسط المتقدّم",
  C1: "متقدّم",
};
