import neo4j, { type Driver } from "neo4j-driver";
import { env, isNeo4jConfigured } from "@/lib/env";

const globalForNeo4j = globalThis as unknown as { neo4jDriver?: Driver };

/** Lazily created singleton driver. Returns null when Neo4j is not configured. */
export function getNeo4jDriver(): Driver | null {
  if (!isNeo4jConfigured()) return null;
  if (!globalForNeo4j.neo4jDriver) {
    globalForNeo4j.neo4jDriver = neo4j.driver(
      env.NEO4J_URI!,
      neo4j.auth.basic(env.NEO4J_USERNAME!, env.NEO4J_PASSWORD!)
    );
  }
  return globalForNeo4j.neo4jDriver;
}

/**
 * Run a single Cypher statement in its own session.
 * Returns null (instead of throwing) when Neo4j is unavailable, so graph
 * syncing stays best-effort and never breaks the primary write path.
 */
export async function runCypher<T = Record<string, unknown>>(
  cypher: string,
  params: Record<string, unknown> = {}
): Promise<T[] | null> {
  const driver = getNeo4jDriver();
  if (!driver) return null;

  const session = driver.session();
  try {
    const result = await session.run(cypher, params);
    return result.records.map((r) => r.toObject() as T);
  } catch (error) {
    console.warn("[neo4j] query failed:", error);
    return null;
  } finally {
    await session.close();
  }
}
