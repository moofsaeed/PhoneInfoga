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

/** One line about what each level covers (pricing, levels page, landing page). */
export const LEVEL_NOTES: Record<Level, string> = {
  "Pre-A1": "أول الكلمات والجمل لمن يبدأ من الصفر",
  A1: "التعريف بالنفس والمواقف البسيطة",
  A2: "أساسيات الحديث اليومي",
  B1: "مواقف الحياة والعمل",
  "B1+": "تعبير أطول وأوضح",
  B2: "نقاش وآراء",
  "B2+": "طلاقة في مواضيع أعمق",
  C1: "لغة متقدّمة ودقيقة",
};
