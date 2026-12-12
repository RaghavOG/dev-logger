import crypto from "crypto";
import OpenAI from "openai";
import {
  getDefaultProvider,
  resolveChatModel,
  resolveEmbeddingModel,
  type ModelProfile,
} from "@/lib/ai/models";

const clientCache = new Map<string, OpenAI>();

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
  const profile = resolveChatModel(options.modelId);
  if (!profile) {
    throw new Error(
      "No chat model configured. Set OPENAI_API_KEY in .env and ensure OPENAI_CHAT_MODEL is set to a light model like gpt-4o-mini."
    );
  }

  const client = getClientForProfile(profile);
  if (!client) {
    throw new Error("Direct OpenAI API key (OPENAI_API_KEY) is missing in .env.");
  }

  // Build parameters safely for direct OpenAI API
  const requestPayload: any = {
    model: profile.model,
    messages,
  };

  // Only pass temperature when specified or default to 0.7 to support standard & reasoning models
  if (options.temperature !== undefined) {
    requestPayload.temperature = options.temperature;
  }

  const response = await client.chat.completions.create(requestPayload);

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
}
