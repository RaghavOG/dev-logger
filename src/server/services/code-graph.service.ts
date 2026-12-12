import path from "path";
import { runCypher } from "@/lib/neo4j";
import { assertRepoOwnedByUser } from "@/server/ownership";
import { searchKnowledge } from "@/server/services/search.service";
import { syncRepoFilesIncremental } from "@/server/services/sync/common";

export interface ExtractedCodeInfo {
  language: string | null;
  symbols: Array<{ name: string; kind: "function" | "class" | "interface" | "type" }>;
  imports: string[];
}

/**
 * Lightweight deterministic symbol & import extractor for TS/JS, Python, and Java.
 */
export function extractSymbolsAndImports(
  filePath: string,
  content: string
): ExtractedCodeInfo {
  const ext = path.extname(filePath).toLowerCase();
  const symbols: ExtractedCodeInfo["symbols"] = [];
  const imports: string[] = [];

  if ([".ts", ".tsx", ".js", ".jsx"].includes(ext)) {
    const fnRegex = /(?:export\s+(?:async\s+)?)?function\s+([A-Za-z0-9_$]+)/g;
    const arrowRegex = /(?:export\s+)?const\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?\(/g;
    const classRegex = /(?:export\s+)?class\s+([A-Za-z0-9_$]+)/g;
    const ifaceRegex = /(?:export\s+)?(?:interface|type)\s+([A-Za-z0-9_$]+)/g;
    const importRegex = /(?:import\s+[\s\S]*?from\s+|require\()["']([^"']+)["']\)?/g;

    for (const m of content.matchAll(fnRegex)) symbols.push({ name: m[1], kind: "function" });
    for (const m of content.matchAll(arrowRegex)) symbols.push({ name: m[1], kind: "function" });
    for (const m of content.matchAll(classRegex)) symbols.push({ name: m[1], kind: "class" });
    for (const m of content.matchAll(ifaceRegex)) symbols.push({ name: m[1], kind: "interface" });
    for (const m of content.matchAll(importRegex)) imports.push(m[1]);

    return {
      language: ext.startsWith(".ts") ? "typescript" : "javascript",
      symbols: symbols.slice(0, 50),
      imports: Array.from(new Set(imports)),
    };
  }

  if (ext === ".py") {
    const defRegex = /^(?:async\s+)?def\s+([A-Za-z0-9_]+)\s*\(/gm;
    const classRegex = /^class\s+([A-Za-z0-9_]+)/gm;
    const importRegex = /^(?:from\s+([A-Za-z0-9_.]+)\s+import|import\s+([A-Za-z0-9_.]+))/gm;

    for (const m of content.matchAll(defRegex)) symbols.push({ name: m[1], kind: "function" });
    for (const m of content.matchAll(classRegex)) symbols.push({ name: m[1], kind: "class" });
    for (const m of content.matchAll(importRegex)) imports.push(m[1] || m[2]);

    return {
      language: "python",
      symbols: symbols.slice(0, 50),
      imports: Array.from(new Set(imports)),
    };
  }

  if (ext === ".java") {
    const classRegex = /(?:public|private|protected)?\s*(?:class|interface|enum|record)\s+([A-Za-z0-9_]+)/g;
    const importRegex = /^import\s+([A-Za-z0-9_.*]+);/gm;

    for (const m of content.matchAll(classRegex)) symbols.push({ name: m[1], kind: "class" });
    for (const m of content.matchAll(importRegex)) imports.push(m[1]);

    return {
      language: "java",
      symbols: symbols.slice(0, 50),
      imports: Array.from(new Set(imports)),
    };
  }

  return { language: null, symbols: [], imports: [] };
}

/**
 * Incrementally sync repository files into Postgres SyncedFile + Neo4j File/Symbol nodes.
 */
export async function indexRepoCodeGraph(options: {
  userId: string;
  repoId: string;
  commitSha?: string;
  files: Array<{ path: string; content: string }>;
}) {
  const { userId, repoId, commitSha, files } = options;
  await assertRepoOwnedByUser(userId, repoId);

  const enriched = files.map((f) => {
    const info = extractSymbolsAndImports(f.path, f.content);
    return { ...f, ...info };
  });

  const syncResult = await syncRepoFilesIncremental({
    repoId,
    commitSha,
    files: enriched.map((f) => ({
      path: f.path,
      content: f.content,
      language: f.language ?? undefined,
    })),
  });

  // Clean up stale File/Symbol nodes in Neo4j
  for (const stalePath of syncResult.stalePaths) {
    const fileId = `${repoId}::${stalePath}`;
    await runCypher(
      `MATCH (f:File {id: $fileId, userId: $userId})
       OPTIONAL MATCH (f)-[:CONTAINS]->(s:Symbol)
       DETACH DELETE f, s`,
      { fileId, userId }
    );
  }

  // Upsert File, Symbol, and DEPENDS_ON edges in Neo4j
  for (const file of enriched) {
    const fileId = `${repoId}::${file.path}`;
    await runCypher(
      `MERGE (f:File {id: $fileId})
       SET f.path = $path, f.language = $language, f.userId = $userId, f.repoId = $repoId
       WITH f
       MATCH (r:Repo {id: $repoId, userId: $userId})
       MERGE (r)-[:HAS_FILE]->(f)`,
      {
        fileId,
        path: file.path,
        language: file.language ?? "unknown",
        userId,
        repoId,
      }
    );

    await runCypher(
      `MATCH (f:File {id: $fileId, userId: $userId})-[c:CONTAINS]->(s:Symbol)
       DETACH DELETE s`,
      { fileId, userId }
    );

    for (const sym of file.symbols) {
      const symId = `${fileId}::${sym.name}`;
      await runCypher(
        `MERGE (s:Symbol {id: $symId})
         SET s.name = $name, s.kind = $kind, s.userId = $userId, s.repoId = $repoId
         WITH s
         MATCH (f:File {id: $fileId, userId: $userId})
         MERGE (f)-[:CONTAINS]->(s)`,
        { symId, name: sym.name, kind: sym.kind, userId, repoId, fileId }
      );
    }

    await runCypher(
      `MATCH (f:File {id: $fileId, userId: $userId})-[d:DEPENDS_ON]->(:File) DELETE d`,
      { fileId, userId }
    );

    for (const imp of file.imports) {
      if (imp.startsWith(".")) {
        const resolved = path.posix
          .normalize(path.posix.join(path.posix.dirname(file.path), imp))
          .replace(/^\.\//, "");
        await runCypher(
          `MATCH (src:File {id: $fileId, userId: $userId}), (dst:File {userId: $userId, repoId: $repoId})
           WHERE dst.path STARTS WITH $resolved
           MERGE (src)-[:DEPENDS_ON]->(dst)`,
          { fileId, userId, repoId, resolved }
        );
      }
    }
  }

  return syncResult;
}

export interface BlastRadiusResult {
  target: string;
  impactedFiles: Array<{ path: string; repoId: string; hops: number }>;
  impactedSymbols: Array<{ name: string; kind: string; filePath?: string }>;
  relatedKnowledge: Array<{ kind: string; id: string; title: string; repoName?: string }>;
}

/**
 * Compute blast radius across Neo4j File/Symbol dependency graph (1-3 hops)
 * plus Hybrid RRF knowledge matches (logs, notes, work items).
 */
export async function queryBlastRadius(options: {
  userId: string;
  target: string;
  repoId?: string;
}): Promise<BlastRadiusResult> {
  const { userId, target, repoId } = options;
  await assertRepoOwnedByUser(userId, repoId);

  const [fileRows, symbolRows, knowledgeHits] = await Promise.all([
    runCypher<{ path: string; repoId: string; hops: number }>(
      `MATCH (t:File {userId: $userId})
       WHERE toLower(t.path) CONTAINS toLower($target)
       OPTIONAL MATCH p = (dep:File {userId: $userId})-[:DEPENDS_ON*1..3]->(t)
       RETURN DISTINCT coalesce(dep.path, t.path) AS path,
              coalesce(dep.repoId, t.repoId) AS repoId,
              CASE WHEN p IS NULL THEN 0 ELSE length(p) END AS hops
       ORDER BY hops ASC
       LIMIT 30`,
      { userId, target }
    ),
    runCypher<{ name: string; kind: string; filePath: string }>(
      `MATCH (f:File {userId: $userId})-[:CONTAINS]->(s:Symbol {userId: $userId})
       WHERE toLower(s.name) CONTAINS toLower($target) OR toLower(f.path) CONTAINS toLower($target)
       RETURN s.name AS name, s.kind AS kind, f.path AS filePath
       LIMIT 30`,
      { userId, target }
    ),
    searchKnowledge(userId, { q: target, repoId, limit: 10 }),
  ]);

  return {
    target,
    impactedFiles: (fileRows ?? []).map((r) => ({
      path: r.path,
      repoId: r.repoId,
      hops: typeof r.hops === "number" ? r.hops : Number(r.hops ?? 0),
    })),
    impactedSymbols: symbolRows ?? [],
    relatedKnowledge: knowledgeHits.map((h) => ({
      kind: h.kind,
      id: h.id,
      title: h.title,
      repoName: h.repoName,
    })),
  };
}
