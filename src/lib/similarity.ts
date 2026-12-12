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

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9_#-]+/)
    .filter((t) => t.length >= 2);
}

/**
 * Compute a BM25-inspired lexical relevance score between a query and document text,
 * with exact-phrase and ticket/symbol (#10492) boost.
 */
export function lexicalBm25Score(query: string, text: string): number {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed || !text) return 0;

  const docLower = text.toLowerCase();
  const qTokens = tokenize(trimmed);
  if (qTokens.length === 0) {
    return docLower.includes(trimmed) ? 1 : 0;
  }

  const docTokens = tokenize(docLower);
  if (docTokens.length === 0) return 0;

  const tfMap = new Map<string, number>();
  for (const t of docTokens) {
    tfMap.set(t, (tfMap.get(t) ?? 0) + 1);
  }

  const k1 = 1.5;
  const b = 0.75;
  const avgDl = 120;
  const dl = docTokens.length;

  let score = 0;
  for (const qt of qTokens) {
    const tf = tfMap.get(qt) ?? 0;
    if (tf > 0) {
      score += (tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * dl) / avgDl));
    }
  }

  // Exact substring / ticket-id / symbol match boost
  if (docLower.includes(trimmed)) {
    score += 2.0;
  }

  return score;
}

export interface HybridRankHit<T> {
  item: T;
  score: number;
  denseRank?: number;
  lexicalRank?: number;
}

/**
 * Hybrid Search with Reciprocal Rank Fusion (RRF):
 * Combines dense cosine similarity ranking and BM25 lexical ranking via:
 *   RRF(d) = sum(1 / (k + rank_i(d)))
 */
export function rankHybridRrf<T>(options: {
  query: string;
  queryEmbedding: number[];
  items: T[];
  getEmbedding: (item: T) => number[];
  getText: (item: T) => string;
  limit: number;
  k?: number;
}): HybridRankHit<T>[] {
  const { query, queryEmbedding, items, getEmbedding, getText, limit, k = 60 } = options;
  if (items.length === 0 || limit <= 0) return [];

  const poolSize = Math.max(limit * 3, 30);

  const denseRanked =
    queryEmbedding.length > 0
      ? items
          .map((item, idx) => ({
            idx,
            score: cosineSimilarity(queryEmbedding, getEmbedding(item)),
          }))
          .filter((x) => x.score > 0.05)
          .sort((a, b) => b.score - a.score)
          .slice(0, poolSize)
      : [];

  const lexicalRanked = items
    .map((item, idx) => ({
      idx,
      score: lexicalBm25Score(query, getText(item)),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, poolSize);

  const fused = new Map<
    number,
    { score: number; denseRank?: number; lexicalRank?: number }
  >();

  denseRanked.forEach((entry, i) => {
    const rank = i + 1;
    const prev = fused.get(entry.idx) ?? { score: 0 };
    prev.score += 1 / (k + rank);
    prev.denseRank = rank;
    fused.set(entry.idx, prev);
  });

  lexicalRanked.forEach((entry, i) => {
    const rank = i + 1;
    const prev = fused.get(entry.idx) ?? { score: 0 };
    prev.score += 1 / (k + rank);
    prev.lexicalRank = rank;
    fused.set(entry.idx, prev);
  });

  return Array.from(fused.entries())
    .map(([idx, meta]) => ({
      item: items[idx],
      score: Math.round(meta.score * 100000) / 100000,
      denseRank: meta.denseRank,
      lexicalRank: meta.lexicalRank,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
