import crypto from "crypto";
import OpenAI from "openai";
import {
  getDefaultProvider,
  getChatFallbackChain,
  resolveEmbeddingModel,
  type ModelProfile,
} from "@/lib/ai/models";

const clientCache = new Map<string, OpenAI>();
const circuitCooldowns = new Map<string, number>();
export const CIRCUIT_COOLDOWN_MS = 60_000;

export function providerCircuitKey(profile: ModelProfile): string {
  const provider = getDefaultProvider();
  const baseUrl = profile.baseUrl ?? provider?.baseUrl ?? "default";
  return `${baseUrl}::${profile.model}`;
}

export function isCircuitOpen(key: string, now: number = Date.now()): boolean {
  const trippedAt = circuitCooldowns.get(key);
  if (trippedAt === undefined) return false;
  if (now - trippedAt >= CIRCUIT_COOLDOWN_MS) {
    circuitCooldowns.delete(key);
    return false;
  }
  return true;
}

export function tripCircuit(key: string, now: number = Date.now()): void {
  circuitCooldowns.set(key, now);
}

export function resetCircuit(key?: string): void {
  if (key) {
    circuitCooldowns.delete(key);
  } else {
    circuitCooldowns.clear();
  }
}

function cacheKey(profile: ModelProfile): string {
  const provider = getDefaultProvider();
  const baseUrl = profile.baseUrl ?? provider?.baseUrl ?? "default";
  const apiKey = profile.apiKey ?? provider?.apiKey ?? "";
  const keyHash = crypto.createHash("sha256").update(apiKey).digest("hex");
  return `${baseUrl}::${keyHash}`;
}

function getClientForProfile(profile: ModelProfile): OpenAI | null {
  const provider = getDefaultProvider();
  const apiKey = profile.apiKey ?? provider?.apiKey;
  if (!apiKey) return null;

  const key = cacheKey(profile);
  if (!clientCache.has(key)) {
    clientCache.set(
      key,
      new OpenAI({
        apiKey,
        baseURL: profile.baseUrl ?? provider?.baseUrl,
      })
    );
  }
  return clientCache.get(key)!;
}

export interface ChatOptions {
  modelId?: string;
  temperature?: number;
}

export interface EmbedOptions {
  modelId?: string;
}

export interface ChatResponse {
  content: string;
  model: string;
  modelId: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

/** Embed text for semantic search. Returns [] when embeddings are unavailable. */
export async function embedText(
  text: string,
  options: EmbedOptions = {}
): Promise<number[]> {
  const profile = resolveEmbeddingModel(options.modelId);
  if (!profile) return [];

  const client = getClientForProfile(profile);
  if (!client) return [];

  try {
    const response = await client.embeddings.create({
      model: profile.model,
      input: text.slice(0, 8000),
    });
    return response.data[0]?.embedding ?? [];
  } catch (error) {
    console.warn(`[ai] embedding failed (${profile.model}):`, error);
    return [];
  }
}

/** Embed text with usage stats return */
export async function embedTextWithUsage(
  text: string,
  options: EmbedOptions = {}
): Promise<{ embedding: number[]; promptTokens: number; totalTokens: number; model: string }> {
  const profile = resolveEmbeddingModel(options.modelId);
  if (!profile) return { embedding: [], promptTokens: 0, totalTokens: 0, model: "unknown" };

  const client = getClientForProfile(profile);
  if (!client) return { embedding: [], promptTokens: 0, totalTokens: 0, model: profile.model };

  try {
    const response = await client.embeddings.create({
      model: profile.model,
      input: text.slice(0, 8000),
    });
    return {
      embedding: response.data[0]?.embedding ?? [],
      promptTokens: response.usage?.prompt_tokens ?? Math.ceil(text.length / 4),
      totalTokens: response.usage?.total_tokens ?? Math.ceil(text.length / 4),
      model: profile.model,
    };
  } catch (error) {
    console.warn(`[ai] embedding failed (${profile.model}):`, error);
    return { embedding: [], promptTokens: 0, totalTokens: 0, model: profile.model };
  }
}

export async function chatCompletion(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  options: ChatOptions = {}
): Promise<ChatResponse> {
  const chain = getChatFallbackChain(options.modelId);
  if (chain.length === 0) {
    throw new Error(
      "No chat model configured. Set OPENAI_API_KEY (or GROQ_API_KEY / GEMINI_API_KEY / OLLAMA_BASE_URL) in .env."
    );
  }

  // Prefer providers whose circuit breaker is closed; if all are open, try the chain anyway as last resort
  const closed = chain.filter((p) => !isCircuitOpen(providerCircuitKey(p)));
  const candidates = closed.length > 0 ? closed : chain;

  let lastError: unknown = null;
  for (const profile of candidates) {
    const client = getClientForProfile(profile);
    if (!client) continue;

    const circuitKey = providerCircuitKey(profile);
    const requestPayload: OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming = {
      model: profile.model,
      messages,
      ...(options.temperature !== undefined ? { temperature: options.temperature } : {}),
    };

    try {
      const response = await client.chat.completions.create(requestPayload);
      resetCircuit(circuitKey);

      const promptTokens = response.usage?.prompt_tokens ?? 0;
      const completionTokens = response.usage?.completion_tokens ?? 0;
      const totalTokens = response.usage?.total_tokens ?? promptTokens + completionTokens;

      return {
        content: response.choices[0]?.message?.content ?? "",
        model: profile.model,
        modelId: profile.id,
        promptTokens,
        completionTokens,
        totalTokens,
      };
    } catch (error) {
      lastError = error;
      tripCircuit(circuitKey);
      console.warn(
        `[ai] chatCompletion failed on ${profile.id} (${profile.model}); tripping 60s circuit:`,
        error instanceof Error ? error.message : error
      );
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All configured LLM providers failed or are in cooldown.");
}
