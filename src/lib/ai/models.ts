import { env } from "@/lib/env";

export type ModelKind = "chat" | "embedding";

export interface ModelProfile {
  /** Stable id used in API requests (e.g. "fast", "strong") */
  id: string;
  label: string;
  model: string;
  kind: ModelKind;
  /** OpenAI-compatible base URL; falls back to default OpenAI when unset */
  baseUrl?: string;
  /** API key; falls back to the default provider key */
  apiKey?: string;
}

export interface ProviderCredentials {
  apiKey: string;
  baseUrl?: string;
}

/**
 * Direct OpenAI provider credentials.
 * LiteLLM and custom AI gateway fallbacks are commented out / disabled by default
 * to ensure direct, light OpenAI calls without gateway parameter restriction errors.
 */
export function getDefaultProvider(): ProviderCredentials | null {
  // Direct OpenAI API key prioritised
  const apiKey = env.OPENAI_API_KEY ?? null;
  
  /*
  // Commented out LiteLLM / AI Gateway fallback:
  // env.LITELLM_API_KEY ?? env.LLM_API_KEY ?? null;
  */

  if (!apiKey) return null;

  // Direct OpenAI base URL (defaults to standard https://api.openai.com/v1 if not specified)
  const baseUrl = env.OPENAI_BASE_URL ?? undefined;

  /*
  // Commented out LiteLLM / AI Gateway base URL fallback:
  // env.LITELLM_BASE_URL ?? env.LLM_BASE_URL ?? undefined;
  */

  return { apiKey, baseUrl };
}

function parseModelsJson(raw: string | undefined, kind: ModelKind): ModelProfile[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as Array<{
      id: string;
      label: string;
      model: string;
      baseUrl?: string;
      apiKey?: string;
    }>;
    return parsed.map((m) => ({ ...m, kind }));
  } catch {
    return [];
  }
}

/** Build the chat model registry using light models (gpt-4o-mini / gpt-3.5-turbo). */
export function getChatModels(): ModelProfile[] {
  const fromJson = parseModelsJson(env.LLM_CHAT_MODELS, "chat");
  if (fromJson.length > 0) return fromJson;

  const models: ModelProfile[] = [];

  // Default to light, fast model (gpt-4o-mini)
  const primaryModel = env.OPENAI_CHAT_MODEL ?? "gpt-4o-mini";

  models.push({
    id: "medium",
    label: "Light Chat (gpt-4o-mini)",
    model: primaryModel,
    kind: "chat",
  });

  if (env.LLM_MODEL_STRONG) {
    models.push({
      id: "strong",
      label: "Strong Chat",
      model: env.LLM_MODEL_STRONG,
      kind: "chat",
    });
  }

  return models;
}

/** Build the embedding model registry using light embeddings. */
export function getEmbeddingModels(): ModelProfile[] {
  const fromJson = parseModelsJson(env.LLM_EMBEDDING_MODELS, "embedding");
  if (fromJson.length > 0) return fromJson;

  const model = env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small";
  if (!model) return [];

  return [{ id: "default", label: "Default embedding (text-embedding-3-small)", model, kind: "embedding" }];
}

export function resolveChatModel(modelId?: string): ModelProfile | null {
  const models = getChatModels();
  if (models.length === 0) return null;
  if (modelId) {
    const found = models.find((m) => m.id === modelId);
    if (found) return found;
  }
  const defaultId = env.LLM_DEFAULT_CHAT_MODEL;
  if (defaultId) {
    const found = models.find((m) => m.id === defaultId);
    if (found) return found;
  }
  return models[0];
}

export function resolveEmbeddingModel(modelId?: string): ModelProfile | null {
  const models = getEmbeddingModels();
  if (models.length === 0) return null;
  if (modelId) {
    const found = models.find((m) => m.id === modelId);
    if (found) return found;
  }
  const defaultId = env.LLM_DEFAULT_EMBEDDING_MODEL;
  if (defaultId) {
    const found = models.find((m) => m.id === defaultId);
    if (found) return found;
  }
  return models[0];
}

/**
 * Ordered LLM fallback chain for chat completions:
 * Primary resolved profile -> LiteLLM/Gateway -> Groq -> Gemini -> local Ollama.
 */
export function getChatFallbackChain(preferredModelId?: string): ModelProfile[] {
  const chain: ModelProfile[] = [];
  const seen = new Set<string>();

  const pushUnique = (profile: ModelProfile | null) => {
    if (!profile) return;
    const sig = `${profile.baseUrl ?? "default"}::${profile.model}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    chain.push(profile);
  };

  pushUnique(resolveChatModel(preferredModelId));

  for (const p of getChatModels()) {
    pushUnique(p);
  }

  const gatewayKey = env.LITELLM_API_KEY ?? env.LLM_API_KEY;
  const gatewayUrl = env.LITELLM_BASE_URL ?? env.LLM_BASE_URL;
  if (gatewayKey && gatewayUrl) {
    pushUnique({
      id: "gateway-fallback",
      label: "AI Gateway Fallback",
      model: env.LLM_MODEL_MEDIUM ?? env.OPENAI_CHAT_MODEL ?? "gpt-4o-mini",
      kind: "chat",
      baseUrl: gatewayUrl,
      apiKey: gatewayKey,
    });
  }

  if (env.GROQ_API_KEY) {
    pushUnique({
      id: "groq-fallback",
      label: "Groq Fallback",
      model: "llama-3.3-70b-versatile",
      kind: "chat",
      baseUrl: "https://api.groq.com/openai/v1",
      apiKey: env.GROQ_API_KEY,
    });
  }

  if (env.GEMINI_API_KEY) {
    pushUnique({
      id: "gemini-fallback",
      label: "Gemini Fallback",
      model: "gemini-2.5-flash",
      kind: "chat",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/",
      apiKey: env.GEMINI_API_KEY,
    });
  }

  if (env.OLLAMA_BASE_URL) {
    pushUnique({
      id: "ollama-fallback",
      label: "Local Ollama",
      model: env.OLLAMA_MODEL ?? "llama3.1",
      kind: "chat",
      baseUrl: env.OLLAMA_BASE_URL,
      apiKey: "ollama",
    });
  }

  return chain;
}

export function isLlmConfigured(): boolean {
  return getDefaultProvider() !== null && getChatModels().length > 0;
}

export function isEmbeddingConfigured(): boolean {
  return getDefaultProvider() !== null && getEmbeddingModels().length > 0;
}
