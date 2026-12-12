import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

/**
 * The ONLY module that talks to an AI provider. Keys are read from server
 * environment variables and never leave this file.
 *
 *   AI_PROVIDER=anthropic (default)  ANTHROPIC_API_KEY, ANTHROPIC_MODEL, ANTHROPIC_EFFORT
 *   AI_PROVIDER=openai               OPENAI_BASE_URL, OPENAI_API_KEY, OPENAI_MODEL
 *                                    (any OpenAI-compatible endpoint, e.g. Ollama)
 */

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type AIErrorKind = "not_configured" | "refused" | "rate_limited" | "upstream" | "invalid_output";

export class AIError extends Error {
  constructor(
    message: string,
    readonly kind: AIErrorKind,
  ) {
    super(message);
    this.name = "AIError";
  }
}

type Provider = "anthropic" | "openai";
type Effort = "low" | "medium" | "high" | "xhigh" | "max";

interface AIConfig {
  provider: Provider;
  model: string;
  anthropicEffort: Effort | null;
  openaiBaseUrl: string;
  openaiApiKey: string;
}

function readConfig(): AIConfig {
  const provider: Provider = (process.env.AI_PROVIDER ?? "anthropic").trim().toLowerCase() === "openai" ? "openai" : "anthropic";
  const effortRaw = (process.env.ANTHROPIC_EFFORT ?? "low").trim().toLowerCase();
  const efforts: Effort[] = ["low", "medium", "high", "xhigh", "max"];
  return {
    provider,
    model:
      provider === "anthropic"
        ? process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-5-5"
        : process.env.OPENAI_MODEL?.trim() || "qwen3:8b",
    // "none" (or any unknown value) omits the effort parameter, e.g. for older models.
    anthropicEffort: efforts.includes(effortRaw as Effort) ? (effortRaw as Effort) : null,
    openaiBaseUrl: (process.env.OPENAI_BASE_URL?.trim() || "http://localhost:11434/v1").replace(/\/+$/, ""),
    openaiApiKey: process.env.OPENAI_API_KEY?.trim() || "ollama",
  };
}

export function getProviderInfo(): { provider: Provider; model: string } {
  const c = readConfig();
  return { provider: c.provider, model: c.model };
}

interface BaseOptions {
  system: string;
  messages: ChatTurn[];
  maxTokens: number;
  signal?: AbortSignal;
  timeoutMs?: number;
}

/** Stream plain text from the configured provider. */
export async function* streamText(opts: BaseOptions): AsyncGenerator<string> {
  const config = readConfig();
  if (config.provider === "anthropic") yield* anthropicStream(config, opts);
  else yield* openaiStream(config, opts);
}

/** Ask for a JSON object matching `schema`; the result is validated with zod. */
export async function generateJSON<T extends z.ZodType>(
  opts: BaseOptions & { schema: T; schemaName: string },
): Promise<z.infer<T>> {
  const config = readConfig();
  return config.provider === "anthropic" ? anthropicJSON(config, opts) : openaiJSON(config, opts);
}

/* ------------------------------------------------------------------ */
/* Anthropic                                                           */
/* ------------------------------------------------------------------ */

let anthropicClient: Anthropic | null = null;

function getAnthropic(): Anthropic {
  if (!anthropicClient) {
    try {
      // Resolves ANTHROPIC_API_KEY (or another configured credential) from the environment.
      anthropicClient = new Anthropic({ maxRetries: 2 });
    } catch {
      throw new AIError("Anthropic credentials are missing. Set ANTHROPIC_API_KEY.", "not_configured");
    }
  }
  return anthropicClient;
}

function mapAnthropicError(e: unknown): AIError {
  if (e instanceof AIError) return e;
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
    return new AIError("The AI provider rejected the credentials.", "not_configured");
  }
  if (e instanceof Anthropic.RateLimitError) return new AIError("The AI provider is rate limiting requests.", "rate_limited");
  if (e instanceof Anthropic.APIUserAbortError) return new AIError("Request aborted.", "upstream");
  if (e instanceof Anthropic.APIError) return new AIError(`AI provider error (${e.status ?? "network"}).`, "upstream");
  if (e instanceof Error && /credential|api key|apiKey|authentication/i.test(e.message)) {
    return new AIError("Anthropic credentials are missing. Set ANTHROPIC_API_KEY.", "not_configured");
  }
  return new AIError("Unexpected AI error.", "upstream");
}

function anthropicExtras(config: AIConfig): { output_config?: { effort: Effort } } {
  return config.anthropicEffort ? { output_config: { effort: config.anthropicEffort } } : {};
}

async function* anthropicStream(config: AIConfig, opts: BaseOptions): AsyncGenerator<string> {
  let stream;
  try {
    stream = getAnthropic().messages.stream(
      {
        model: config.model,
        max_tokens: opts.maxTokens,
        system: opts.system,
        messages: opts.messages,
        cache_control: { type: "ephemeral" },
        ...anthropicExtras(config),
      },
      { signal: opts.signal, timeout: opts.timeoutMs ?? 60_000 },
    );
  } catch (e) {
    throw mapAnthropicError(e);
  }

  let produced = false;
  try {
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        produced = true;
        yield event.delta.text;
      }
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") {
      if (!produced) throw new AIError("The model declined to answer.", "refused");
    }
  } catch (e) {
    throw mapAnthropicError(e);
  }
}

async function anthropicJSON<T extends z.ZodType>(
  config: AIConfig,
  opts: BaseOptions & { schema: T; schemaName: string },
): Promise<z.infer<T>> {
  try {
    const response = await getAnthropic().messages.parse(
      {
        model: config.model,
        max_tokens: opts.maxTokens,
        system: opts.system,
        messages: opts.messages,
        output_config: {
          format: zodOutputFormat(opts.schema),
          ...(config.anthropicEffort ? { effort: config.anthropicEffort } : {}),
        },
      },
      { signal: opts.signal, timeout: opts.timeoutMs ?? 60_000 },
    );
    if (response.stop_reason === "refusal") throw new AIError("The model declined to answer.", "refused");
    if (response.stop_reason === "max_tokens") throw new AIError("The model output was cut off.", "invalid_output");
    if (response.parsed_output == null) throw new AIError("The model returned invalid JSON.", "invalid_output");
    return response.parsed_output as z.infer<T>;
  } catch (e) {
    if (e instanceof AIError) throw e;
    if (e instanceof Anthropic.APIError || e instanceof Anthropic.AuthenticationError) throw mapAnthropicError(e);
    if (e instanceof z.ZodError || e instanceof SyntaxError) {
      throw new AIError("The model output did not match the expected format.", "invalid_output");
    }
    throw mapAnthropicError(e);
  }
}

/* ------------------------------------------------------------------ */
/* OpenAI-compatible (Ollama, LM Studio, vLLM, OpenRouter, ...)        */
/* ------------------------------------------------------------------ */

function openaiMessages(opts: BaseOptions) {
  return [{ role: "system" as const, content: opts.system }, ...opts.messages];
}

async function openaiFetch(config: AIConfig, body: Record<string, unknown>, opts: BaseOptions): Promise<Response> {
  const timeout = AbortSignal.timeout(opts.timeoutMs ?? 120_000);
  const signal = opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout;
  let res: Response;
  try {
    res = await fetch(`${config.openaiBaseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${config.openaiApiKey}` },
      body: JSON.stringify({ model: config.model, ...body }),
      signal,
    });
  } catch {
    throw new AIError(`Could not reach the AI endpoint at ${config.openaiBaseUrl}. Is it running?`, "not_configured");
  }
  if (res.status === 401 || res.status === 403) throw new AIError("The AI endpoint rejected the credentials.", "not_configured");
  if (res.status === 404) throw new AIError(`Model "${config.model}" not found on the AI endpoint.`, "not_configured");
  if (res.status === 429) throw new AIError("The AI endpoint is rate limiting requests.", "rate_limited");
  if (!res.ok) throw new AIError(`AI endpoint error (${res.status}).`, "upstream");
  return res;
}

/** Removes <think>…</think> blocks that reasoning models (e.g. qwen3) may emit inline. */
class ThinkStripper {
  private buffer = "";
  private inThink = false;

  push(chunk: string): string {
    this.buffer += chunk;
    let out = "";
    for (;;) {
      if (this.inThink) {
        const end = this.buffer.indexOf("</think>");
        if (end === -1) {
          this.buffer = this.buffer.slice(-8);
          return out;
        }
        this.buffer = this.buffer.slice(end + 8);
        this.inThink = false;
      } else {
        const start = this.buffer.indexOf("<think>");
        if (start === -1) {
          // Keep a possible partial "<think" tag at the end for the next chunk.
          const lt = this.buffer.lastIndexOf("<");
          const keep = lt !== -1 && "<think>".startsWith(this.buffer.slice(lt)) ? this.buffer.length - lt : 0;
          out += this.buffer.slice(0, this.buffer.length - keep);
          this.buffer = this.buffer.slice(this.buffer.length - keep);
          return out;
        }
        out += this.buffer.slice(0, start);
        this.buffer = this.buffer.slice(start + 7);
        this.inThink = true;
      }
    }
  }

  flush(): string {
    const rest = this.inThink ? "" : this.buffer;
    this.buffer = "";
    return rest;
  }
}

async function* openaiStream(config: AIConfig, opts: BaseOptions): AsyncGenerator<string> {
  const res = await openaiFetch(config, { messages: openaiMessages(opts), stream: true, max_tokens: opts.maxTokens }, opts);
  if (!res.body) throw new AIError("The AI endpoint returned an empty stream.", "upstream");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const stripper = new ThinkStripper();
  let pending = "";
  let started = false;

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      const lines = pending.split("\n");
      pending = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const data = trimmed.slice(5).trim();
        if (data === "[DONE]") continue;
        let delta = "";
        try {
          const json = JSON.parse(data) as { choices?: { delta?: { content?: string | null } }[] };
          delta = json.choices?.[0]?.delta?.content ?? "";
        } catch {
          continue;
        }
        let text = stripper.push(delta);
        if (!started) {
          text = text.replace(/^\s+/, "");
          if (text) started = true;
        }
        if (text) yield text;
      }
    }
    const rest = stripper.flush();
    if (rest) yield rest;
  } catch (e) {
    if (e instanceof AIError) throw e;
    throw new AIError("The AI stream was interrupted.", "upstream");
  } finally {
    reader.releaseLock();
  }
}

function extractJsonObject(text: string): unknown {
  const cleaned = text
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/```(?:json)?/gi, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new SyntaxError("No JSON object found");
  }
}

async function openaiJSON<T extends z.ZodType>(
  config: AIConfig,
  opts: BaseOptions & { schema: T; schemaName: string },
): Promise<z.infer<T>> {
  const jsonSchema = z.toJSONSchema(opts.schema, { target: "draft-7", unrepresentable: "any" });
  const system = `${opts.system}\n\nRespond with a single JSON object only. No markdown, no commentary.`;
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await openaiFetch(
      config,
      {
        messages: openaiMessages({ ...opts, system }),
        stream: false,
        max_tokens: opts.maxTokens,
        response_format: { type: "json_schema", json_schema: { name: opts.schemaName, schema: jsonSchema, strict: true } },
      },
      opts,
    );
    const body = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
    const content = body.choices?.[0]?.message?.content ?? "";
    try {
      const parsed = opts.schema.safeParse(extractJsonObject(content));
      if (parsed.success) return parsed.data;
      lastError = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    } catch (e) {
      lastError = (e as Error).message;
    }
  }
  throw new AIError(`The model output did not match the expected format (${lastError.slice(0, 300)}).`, "invalid_output");
}
