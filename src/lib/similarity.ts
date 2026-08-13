/** Cosine similarity between two vectors. Returns 0 for mismatched/empty vectors. */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/** Rank items by cosine similarity to a query embedding, highest first. */
export function rankBySimilarity<T>(
  queryEmbedding: number[],
  items: T[],
  getEmbedding: (item: T) => number[],
  limit: number
): { item: T; score: number }[] {
  return items
    .map((item) => ({
      item,
      score: cosineSimilarity(queryEmbedding, getEmbedding(item)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
