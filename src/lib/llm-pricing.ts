/**
 * Standardized LLM Pricing Engine (Rates per 1 Million Tokens in USD)
 */

export interface ModelPricing {
  inputPer1M: number;
  outputPer1M: number;
  provider: "OpenAI" | "Anthropic" | "DeepSeek" | "Local / Self-Hosted" | "Custom";
  description: string;
}

export const LLM_PRICING_TABLE: Record<string, ModelPricing> = {
  // OpenAI Models
  "gpt-4o-mini": {
    inputPer1M: 0.15,
    outputPer1M: 0.60,
    provider: "OpenAI",
    description: "Fast & cost-effective general-purpose reasoning model",
  },
  "gpt-4o": {
    inputPer1M: 2.50,
    outputPer1M: 10.00,
    provider: "OpenAI",
    description: "High-intelligence flagship multimodal model",
  },
  "gpt-4-turbo": {
    inputPer1M: 10.00,
    outputPer1M: 30.00,
    provider: "OpenAI",
    description: "Previous-generation high-compute frontier model",
  },
  "text-embedding-3-small": {
    inputPer1M: 0.02,
    outputPer1M: 0.00,
    provider: "OpenAI",
    description: "1536-dimension dense vector embedding model",
  },
  "text-embedding-3-large": {
    inputPer1M: 0.13,
    outputPer1M: 0.00,
    provider: "OpenAI",
    description: "3072-dimension high-accuracy dense vector embedding model",
  },

  // Anthropic Models
  "claude-3-5-sonnet": {
    inputPer1M: 3.00,
    outputPer1M: 15.00,
    provider: "Anthropic",
    description: "Frontier code generation & complex system design reasoning",
  },
  "claude-3-haiku": {
    inputPer1M: 0.25,
    outputPer1M: 1.25,
    provider: "Anthropic",
    description: "Ultra-fast lightweight micro-agent model",
  },
  "claude-3-opus": {
    inputPer1M: 15.00,
    outputPer1M: 75.00,
    provider: "Anthropic",
    description: "Deep reasoning enterprise analysis model",
  },

  // DeepSeek Models
  "deepseek-r1": {
    inputPer1M: 0.55,
    outputPer1M: 2.19,
    provider: "DeepSeek",
    description: "Open-weights reasoning model with mathematical & coding chain-of-thought",
  },
  "deepseek-chat": {
    inputPer1M: 0.14,
    outputPer1M: 0.28,
    provider: "DeepSeek",
    description: "General chat & conversational assistant model",
  },

  // Self-Hosted / Local Ollama Models (Zero API cost)
  "ollama/llama3.2": {
    inputPer1M: 0.00,
    outputPer1M: 0.00,
    provider: "Local / Self-Hosted",
    description: "Self-hosted local Llama 3.2 on corporate hardware",
  },
  "ollama/qwen2.5-coder": {
    inputPer1M: 0.00,
    outputPer1M: 0.00,
    provider: "Local / Self-Hosted",
    description: "Self-hosted specialized code intelligence model",
  },
};

/**
 * Calculates the exact cost in USD for an LLM invocation.
 */
export function calculateLlmCost(
  model: string,
  promptTokens: number = 0,
  completionTokens: number = 0
): number {
  const normalizedModel = model.toLowerCase().trim();
  const pricing =
    LLM_PRICING_TABLE[normalizedModel] ||
    // Fallback search by prefix or substring
    Object.entries(LLM_PRICING_TABLE).find(([key]) =>
      normalizedModel.includes(key)
    )?.[1] || {
      inputPer1M: 0.50, // Conservative default
      outputPer1M: 1.50,
      provider: "Custom",
      description: "Custom model",
    };

  const inputCost = (promptTokens / 1_000_000) * pricing.inputPer1M;
  const outputCost = (completionTokens / 1_000_000) * pricing.outputPer1M;
  const totalCost = inputCost + outputCost;

  // Round to 6 decimal places (e.g. $0.000125)
  return Math.round(totalCost * 1_000_000) / 1_000_000;
}

/**
 * Returns formatted pricing info for all supported models.
 */
export function getAllModelPricing() {
  return Object.entries(LLM_PRICING_TABLE).map(([model, pricing]) => ({
    model,
    ...pricing,
  }));
}
