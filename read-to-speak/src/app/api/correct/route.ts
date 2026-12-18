import { z } from "zod";
import { generateJSON } from "@/lib/ai";
import { correctionSystemPrompt, correctionUserMessage } from "@/lib/ai/prompts";
import { canOpenLesson } from "@/lib/access";
import { aiErrorResponse, jsonError, rateLimit, readJson } from "@/lib/api";
import { type CorrectionResult } from "@/lib/correction";
import { getPreviewLesson } from "@/lib/admin";
import { getLesson } from "@/lib/lessons";
import { createUserSupabase, getCurrentUser } from "@/lib/supabase/server";

export const maxDuration = 60;

const RequestSchema = z.object({
  lessonId: z.string().min(1).max(80),
  /** Set by the admin preview: use the lesson being edited (admins only). */
  preview: z.boolean().optional(),
  promptIndex: z.number().int().min(0).max(2),
  answer: z.string().trim().min(2).max(2000),
});

/** What we ask the model for. Kept loose (no numeric bounds) and normalised below. */
const ModelOutputSchema = z.object({
  corrected: z.string(),
  mistakes: z.array(z.object({ wrong: z.string(), right: z.string(), why: z.string() })),
  good: z.string(),
  tip: z.string(),
  score: z.number(),
  followup: z.string(),
});

export async function POST(req: Request): Promise<Response> {
  const user = await getCurrentUser();
  const limited = await rateLimit(req, user?.id ?? null);
  if (limited) return limited;

  const body = await readJson(req, RequestSchema);
  if ("response" in body) return body.response;
  const { lessonId, promptIndex, answer } = body.data;

  const previewLesson = body.data.preview ? await getPreviewLesson(lessonId) : null;
  const lesson = previewLesson ?? (await getLesson(lessonId));
  if (!lesson) return jsonError(404, "الدرس غير موجود.");
  if (!(await canOpenLesson(lesson))) return jsonError(403, "هذا الدرس غير متاح في خطتك الحالية.");
  const question = lesson.prompts[promptIndex];

  try {
    const out = await generateJSON({
      system: correctionSystemPrompt(lesson),
      messages: [{ role: "user", content: correctionUserMessage(question, answer) }],
      schema: ModelOutputSchema,
      schemaName: "speaking_feedback",
      maxTokens: 2000,
      signal: req.signal,
    });
    const result: CorrectionResult = {
      corrected: out.corrected.trim().slice(0, 3000),
      mistakes: out.mistakes
        .filter((m) => m.wrong.trim() && m.right.trim())
        .slice(0, 6)
        .map((m) => ({ wrong: m.wrong.trim().slice(0, 300), right: m.right.trim().slice(0, 300), why: m.why.trim().slice(0, 400) })),
      good: out.good.trim().slice(0, 600),
      tip: out.tip.trim().slice(0, 600),
      score: Math.min(10, Math.max(1, Math.round(Number.isFinite(out.score) ? out.score : 5))),
      followup: out.followup.trim().slice(0, 300),
    };
    if (user && !previewLesson) await saveAttempt(user.id, lessonId, promptIndex, answer, result);
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return aiErrorResponse(e);
  }
}

/** Keeps the learner's history for /me. Uses their own session, so row-level security applies. A failure never blocks the feedback. */
async function saveAttempt(userId: string, lessonId: string, promptIndex: number, answer: string, result: CorrectionResult) {
  try {
    const supabase = await createUserSupabase();
    if (!supabase) return;
    const { error } = await supabase.from("speaking_attempts").insert({
      user_id: userId,
      lesson_id: lessonId,
      prompt_index: promptIndex,
      answer,
      feedback: result,
      score: result.score,
    });
    if (error) console.error(`[attempts] could not save: ${error.message}`);
  } catch (e) {
    console.error(`[attempts] could not save: ${e instanceof Error ? e.message : String(e)}`);
  }
}
