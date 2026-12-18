import { z } from "zod";
import { AIError, streamText, type ChatTurn } from "@/lib/ai";
import { chatSystemPrompt } from "@/lib/ai/prompts";
import { canOpenLesson } from "@/lib/access";
import { aiErrorResponse, jsonError, rateLimit, readJson } from "@/lib/api";
import { getPreviewLesson } from "@/lib/admin";
import { getLesson } from "@/lib/lessons";
import { getCurrentUser } from "@/lib/supabase/server";
import { countWordUses } from "@/lib/words";

export const maxDuration = 60;

/** Only the most recent turns are sent to the model. */
const MAX_TURNS = 20;

const RequestSchema = z.object({
  lessonId: z.string().min(1).max(80),
  /** Set by the admin preview: use the lesson being edited (admins only). */
  preview: z.boolean().optional(),
  messages: z
    .array(
      // The learner's own turns are capped at 2000 characters. Partner replies come back from the
      // client as saved (up to 4000 in the progress store), so longer ones are cut, not refused:
      // a single long reply must not lock the learner out of the conversation.
      z.discriminatedUnion("role", [
        z.object({ role: z.literal("user"), content: z.string().trim().min(1).max(2000) }),
        z.object({ role: z.literal("assistant"), content: z.string().trim().min(1).max(8000).transform((t) => t.slice(0, 4000)) }),
      ]),
    )
    .min(1)
    .max(60),
  wordUses: z.record(z.string().max(40), z.number().int().min(0).max(99)).optional(),
});

export async function POST(req: Request): Promise<Response> {
  const user = await getCurrentUser();
  const limited = await rateLimit(req, user?.id ?? null);
  if (limited) return limited;

  const body = await readJson(req, RequestSchema);
  if ("response" in body) return body.response;
  const { lessonId, wordUses = {} } = body.data;

  const previewLesson = body.data.preview ? await getPreviewLesson(lessonId) : null;
  const lesson = previewLesson ?? (await getLesson(lessonId));
  if (!lesson) return jsonError(404, "الدرس غير موجود.");
  if (!(await canOpenLesson(lesson))) return jsonError(403, "هذا الدرس غير متاح في خطتك الحالية.");

  // Keep the last 20 turns. The model needs the conversation to start with the learner,
  // so a leading partner message (e.g. the opening question) gets a short learner turn before it.
  let messages: ChatTurn[] = body.data.messages.slice(-MAX_TURNS);
  if (messages[messages.length - 1].role !== "user") {
    return jsonError(400, "آخر رسالة يجب أن تكون منك.");
  }
  if (messages[0].role === "assistant") messages = [{ role: "user", content: "Hi! I'm ready to practice." }, ...messages];

  // Usage per target word: the larger of what the client tracked and what this conversation shows.
  const usage: Record<string, number> = {};
  const learnerText = messages.filter((m) => m.role === "user").map((m) => m.content).join("\n");
  for (const w of lesson.words) usage[w.word] = Math.max(wordUses[w.word] ?? 0, countWordUses(learnerText, w));
  const focusWord = lesson.words.reduce((min, w) => (usage[w.word] < usage[min.word] ? w : min), lesson.words[0]).word;

  const iterator = streamText({
    system: chatSystemPrompt(lesson, usage, focusWord),
    messages,
    maxTokens: 400,
    signal: req.signal,
  });

  // Pull the first chunk before answering so configuration errors become proper HTTP errors.
  let first: IteratorResult<string>;
  try {
    first = await iterator.next();
  } catch (e) {
    return aiErrorResponse(e);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      if (!first.done && first.value) controller.enqueue(encoder.encode(first.value));
      if (first.done) controller.close();
    },
    async pull(controller) {
      try {
        const { value, done } = await iterator.next();
        if (done) controller.close();
        else if (value) controller.enqueue(encoder.encode(value));
      } catch (e) {
        console.error(`[ai] stream: ${e instanceof AIError ? `${e.kind}: ${e.message}` : String(e)}`);
        controller.enqueue(encoder.encode("\n\n[انقطع الاتصال بالمساعد. أعد إرسال رسالتك.]"));
        controller.close();
      }
    },
    async cancel() {
      await iterator.return(undefined);
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
