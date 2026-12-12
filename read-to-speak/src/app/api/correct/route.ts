import { z } from "zod";
import { generateJSON } from "@/lib/ai";
import { correctionSystemPrompt, correctionUserMessage } from "@/lib/ai/prompts";
import { aiErrorResponse, jsonError, rateLimit, readJson } from "@/lib/api";
import { type CorrectionResult } from "@/lib/correction";
import { getLesson } from "@/lib/lessons";

export const maxDuration = 60;

const RequestSchema = z.object({
  lessonId: z.string().min(1).max(80),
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
  const limited = rateLimit(req, "correct", 12, 60_000);
  if (limited) return limited;

  const body = await readJson(req, RequestSchema);
  if ("response" in body) return body.response;
  const { lessonId, promptIndex, answer } = body.data;

  const lesson = getLesson(lessonId);
  if (!lesson) return jsonError(404, "الدرس غير موجود.");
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
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return aiErrorResponse(e);
  }
}
