/**
 * Standardized LLM Pricing Engine with Indian Rupee (₹ INR) & USD conversion
 */

export const USD_TO_INR_RATE = 87.50; // Standard USD to INR conversion rate

export interface ModelPricing {
  inputPer1M: number; // in USD
  outputPer1M: number; // in USD
  inputPer1MInr: number; // in INR (₹)
  outputPer1MInr: number; // in INR (₹)
  provider: "OpenAI" | "Anthropic" | "DeepSeek" | "Local / Self-Hosted" | "Custom";
  description: string;
}

const RAW_PRICING_TABLE: Record<
  string,
  {
    inputPer1M: number;
    outputPer1M: number;
    provider: "OpenAI" | "Anthropic" | "DeepSeek" | "Local / Self-Hosted" | "Custom";
    description: string;
  }
> = {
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

export const LLM_PRICING_TABLE: Record<string, ModelPricing> = Object.fromEntries(
  Object.entries(RAW_PRICING_TABLE).map(([model, p]) => [
    model,
    {
      ...p,
      inputPer1MInr: Math.round(p.inputPer1M * USD_TO_INR_RATE * 100) / 100,
      outputPer1MInr: Math.round(p.outputPer1M * USD_TO_INR_RATE * 100) / 100,
    },
  ])
);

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
    Object.entries(LLM_PRICING_TABLE).find(([key]) =>
      normalizedModel.includes(key)
    )?.[1] || {
      inputPer1M: 0.50,
      outputPer1M: 1.50,
      inputPer1MInr: 43.75,
      outputPer1MInr: 131.25,
      provider: "Custom",
      description: "Custom model",
    };

  const inputCost = (promptTokens / 1_000_000) * pricing.inputPer1M;
  const outputCost = (completionTokens / 1_000_000) * pricing.outputPer1M;
  const totalCost = inputCost + outputCost;

  return Math.round(totalCost * 1_000_000) / 1_000_000;
}

/**
 * Converts USD amount to INR (₹)
 */
export function usdToInr(usdAmount: number): number {
  return (usdAmount || 0) * USD_TO_INR_RATE;
}

/**
 * Formats a currency amount nicely in Indian Rupees (₹).
 * Handles all fraction digit bounds safely (minimum <= maximum <= 20).
 * e.g. ₹0.035, ₹12.50, ₹1,250.00
 */
export function formatInr(
  amountInr: number,
  options: { maxDecimals?: number; minDecimals?: number } = {}
): string {
  const safeAmount = Number.isFinite(amountInr) ? amountInr : 0;
  
  const rawMax = options.maxDecimals !== undefined ? options.maxDecimals : (safeAmount < 1 ? 4 : 2);
  const rawMin = options.minDecimals !== undefined ? options.minDecimals : Math.min(rawMax, (safeAmount < 1 ? 2 : 2));

  // Ensure 0 <= minDecimals <= maxDecimals <= 20
  const maxDecimals = Math.max(0, Math.min(20, rawMax));
  const minDecimals = Math.max(0, Math.min(maxDecimals, rawMin));

  try {
    const formattedNumber = new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: minDecimals,
      maximumFractionDigits: maxDecimals,
    }).format(safeAmount);

    return `₹${formattedNumber}`;
  } catch {
    return `₹${safeAmount.toFixed(maxDecimals)}`;
  }
}

/**
 * Formats USD amount directly into Rupees (₹).
 */
export function formatUsdAsInr(usdAmount: number, maxDecimals: number = 4): string {
  const inr = usdToInr(usdAmount);
  return formatInr(inr, { maxDecimals });
}

/**
 * Returns formatted pricing info for all supported models in Rupees.
 */
export function getAllModelPricing() {
  return Object.entries(LLM_PRICING_TABLE).map(([model, pricing]) => ({
    model,
    ...pricing,
  }));
}
