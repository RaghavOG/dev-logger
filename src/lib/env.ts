import { z } from "zod";

/**
 * Central, validated view of every environment variable the app uses.
 * Optional integrations degrade gracefully when unset.
 *
 * LLM naming follows enterprise AI conventions:
 *   LITELLM_* / LLM_* aliases are accepted alongside OPENAI_*.
 */
const emptyToUndefined = z.literal("").transform(() => undefined);
const optionalString = z.string().min(1).or(emptyToUndefined).optional();
const optionalUrl = z.string().url().or(emptyToUndefined).optional();

const envSchema = z.object({
  DATABASE_URL: optionalString,

  AUTH_SECRET: optionalString,
  ENABLE_DEV_AUTH: z.enum(["true", "false"]).optional(),
  AUTH_GITHUB_ID: optionalString,
  AUTH_GITHUB_SECRET: optionalString,
  AUTH_MICROSOFT_ENTRA_ID_ID: optionalString,
  AUTH_MICROSOFT_ENTRA_ID_SECRET: optionalString,
  AUTH_MICROSOFT_ENTRA_ID_ISSUER: optionalString,

  AZURE_DEVOPS_ORG: optionalString,
  /** Fallback PAT when OAuth token is unavailable (enterprise AI style) */
  AZURE_DEVOPS_PAT: optionalString,

  NEO4J_URI: optionalString,
  NEO4J_USERNAME: optionalString,
  NEO4J_PASSWORD: optionalString,

  // --- Primary LLM provider (OpenAI-compatible) ---
  OPENAI_API_KEY: optionalString,
  OPENAI_BASE_URL: optionalUrl,
  OPENAI_CHAT_MODEL: z.string().default("gpt-4o-mini"),
  OPENAI_EMBEDDING_MODEL: z.string().default("text-embedding-3-small"),

  // --- enterprise AI / rca-chat-backend aliases ---
  LITELLM_API_KEY: optionalString,
  LITELLM_BASE_URL: optionalUrl,
  LLM_API_KEY: optionalString,
  LLM_BASE_URL: optionalUrl,
  LLM_MODEL_STRONG: optionalString,
  LLM_MODEL_MEDIUM: optionalString,
  LLM_MODEL_EMBEDDING: optionalString,

  // --- Multi-model registry & Fallback Providers ---
  LLM_CHAT_MODELS: optionalString,
  LLM_EMBEDDING_MODELS: optionalString,
  LLM_DEFAULT_CHAT_MODEL: optionalString,
  LLM_DEFAULT_EMBEDDING_MODEL: optionalString,
  GROQ_API_KEY: optionalString,
  GEMINI_API_KEY: optionalString,
  ANTHROPIC_API_KEY: optionalString,
  OLLAMA_BASE_URL: optionalUrl,
  OLLAMA_MODEL: optionalString,
});

export const env = envSchema.parse(process.env);

export const isNeo4jConfigured = () =>
  Boolean(env.NEO4J_URI && env.NEO4J_USERNAME && env.NEO4J_PASSWORD);
