import { z } from "zod";
import { AIError, streamText, type ChatTurn } from "@/lib/ai";
import { chatSystemPrompt } from "@/lib/ai/prompts";
import { canOpenLesson } from "@/lib/access";
import { aiErrorResponse, jsonError, rateLimit, readJson } from "@/lib/api";
import { getLesson } from "@/lib/lessons";
import { getCurrentUser } from "@/lib/supabase/server";
import { countWordUses } from "@/lib/words";

export const maxDuration = 60;

/** Only the most recent turns are sent to the model. */
const MAX_TURNS = 20;

const RequestSchema = z.object({
  lessonId: z.string().min(1).max(80),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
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

  const lesson = await getLesson(lessonId);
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
