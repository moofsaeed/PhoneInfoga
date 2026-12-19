import type { StepId } from "./progress/store";

/** The 6-step method, shared by the home page and the lesson stepper. */
export const METHOD: { id: StepId; short: string; title: string; description: string }[] = [
  { id: "listen", short: "استماع", title: "استمع أولًا", description: "استمع إلى النص كاملًا قبل أن تراه، ثم أجب عن أسئلة الفهم." },
  { id: "shadow", short: "ترديد", title: "ردّد بصوتك", description: "استمع لكل جملة وكرّرها بصوتك مباشرة، وشاهد الكلمات التي التقطها التعرّف على الكلام." },
  { id: "read", short: "قراءة", title: "اقرأ النص", description: "الكلمات الجديدة مظلّلة بكل صيغها. المسها لترى المعنى وتسمع النطق." },
  { id: "words", short: "كلمات", title: "تعلّم الكلمات", description: "خمس كلمات بمعانيها العربية وأمثلة تسمعها وتكرّرها." },
  { id: "speak", short: "تحدّث", title: "تحدّث وصحّح", description: "أجب عن سؤال مفتوح بصوتك أو بالكتابة، واحصل على تصحيح فوري ودرجة." },
  { id: "chat", short: "محادثة", title: "حاور شريكك", description: "محادثة مع شريك دراسة ذكي يدفعك لاستخدام كل كلمة لم تستخدمها بعد." },
];
