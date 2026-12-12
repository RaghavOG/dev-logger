import {
  getChatModels,
  getEmbeddingModels,
  getDefaultProvider,
  isEmbeddingConfigured,
  isLlmConfigured,
  resolveChatModel,
  resolveEmbeddingModel,
} from "@/lib/ai/models";
import { env, isNeo4jConfigured } from "@/lib/env";

export interface ModelsResponse {
  chat: Array<{ id: string; label: string; model: string }>;
  embedding: Array<{ id: string; label: string; model: string }>;
  defaultChatModelId: string | null;
  defaultEmbeddingModelId: string | null;
  providerConfigured: boolean;
}

export function listAvailableModels(): ModelsResponse {
  const chat = getChatModels();
  const embedding = getEmbeddingModels();
  const provider = getDefaultProvider();

  return {
    chat: chat.map(({ id, label, model }) => ({ id, label, model })),
    embedding: embedding.map(({ id, label, model }) => ({ id, label, model })),
    defaultChatModelId: resolveChatModel()?.id ?? chat[0]?.id ?? null,
    defaultEmbeddingModelId: resolveEmbeddingModel()?.id ?? embedding[0]?.id ?? null,
    providerConfigured: provider !== null,
  };
}

export interface IntegrationStatus {
  postgres: boolean;
  neo4j: boolean;
  llm: boolean;
  embeddings: boolean;
  githubAuth: boolean;
  microsoftAuth: boolean;
  azureDevops: boolean;
}

export function getIntegrationStatus(): IntegrationStatus {
  return {
    postgres: Boolean(env.DATABASE_URL),
    neo4j: isNeo4jConfigured(),
    llm: isLlmConfigured(),
    embeddings: isEmbeddingConfigured(),
    githubAuth: Boolean(env.AUTH_GITHUB_ID && env.AUTH_GITHUB_SECRET),
    microsoftAuth: Boolean(
      env.AUTH_MICROSOFT_ENTRA_ID_ID && env.AUTH_MICROSOFT_ENTRA_ID_SECRET
    ),
    azureDevops: Boolean(env.AZURE_DEVOPS_ORG),
  };
}
