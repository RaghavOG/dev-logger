import { runCypher } from "@/lib/neo4j";

/**
 * Knowledge graph model (all nodes carry `userId` for scoping):
 *
 *   (:Developer)-[:OWNS]->(:Repo)
 *   (:Developer)-[:LOGGED]->(:LogEntry)-[:IN_REPO]->(:Repo)
 *   (:LogEntry)-[:ABOUT]->(:WorkItem)-[:BELONGS_TO]->(:Repo)
 *   (:Developer)-[:WORKS_ON]->(:WorkItem)
 *   (:Developer)-[:WROTE]->(:Note)-[:DOCUMENTS]->(:Repo)
 *   (:LogEntry|:Note)-[:TAGGED]->(:Tag)
 *
 * All writes are idempotent MERGEs keyed on stable ids, and best-effort:
 * when Neo4j is down or unconfigured they no-op with a warning.
 */

export interface GraphNode {
  id: string;
  label: string;
  name: string;
  meta?: Record<string, string>;
}

export interface GraphLink {
  source: string;
  target: string;
  type: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

const tagId = (userId: string, tag: string) => `${userId}::tag::${tag.toLowerCase()}`;

export async function syncDeveloper(user: { id: string; name?: string | null }) {
  await runCypher(
    `MERGE (d:Developer {id: $id})
     SET d.name = $name, d.userId = $id`,
    { id: user.id, name: user.name ?? "Developer" }
  );
}

export async function syncRepo(repo: {
  id: string;
  userId: string;
  name: string;
}) {
  await runCypher(
    `MERGE (r:Repo {id: $id})
     SET r.name = $name, r.userId = $userId
     WITH r
     MERGE (d:Developer {id: $userId})
     ON CREATE SET d.userId = $userId
     MERGE (d)-[:OWNS]->(r)`,
    repo
  );
}

export async function syncWorkItem(item: {
  id: string;
  userId: string;
  repoId?: string | null;
  title: string;
  type: string;
  status: string;
}) {
  await runCypher(
    `MERGE (w:WorkItem {id: $id})
     SET w.title = $title, w.type = $type, w.status = $status, w.userId = $userId
     WITH w
     MERGE (d:Developer {id: $userId})
     ON CREATE SET d.userId = $userId
     MERGE (d)-[:WORKS_ON]->(w)`,
    item
  );
  await runCypher(
    `MATCH (w:WorkItem {id: $id, userId: $userId})-[r:BELONGS_TO]->(:Repo) DELETE r`,
    { id: item.id, userId: item.userId }
  );
  if (item.repoId) {
    await runCypher(
      `MATCH (w:WorkItem {id: $id, userId: $userId}), (r:Repo {id: $repoId, userId: $userId})
       MERGE (w)-[:BELONGS_TO]->(r)`,
      { id: item.id, userId: item.userId, repoId: item.repoId }
    );
  }
}

export async function syncLogEntry(log: {
  id: string;
  userId: string;
  repoId?: string | null;
  workItemId?: string | null;
  date: string;
  content: string;
  tags: string[];
}) {
  await runCypher(
    `MERGE (l:LogEntry {id: $id})
     SET l.date = $date, l.snippet = $snippet, l.userId = $userId
     WITH l
     MERGE (d:Developer {id: $userId})
     ON CREATE SET d.userId = $userId
     MERGE (d)-[:LOGGED]->(l)`,
    {
      id: log.id,
      userId: log.userId,
      date: log.date,
      snippet: log.content.slice(0, 120),
    }
  );
  await runCypher(
    `MATCH (l:LogEntry {id: $id, userId: $userId})-[r:IN_REPO|ABOUT]->() DELETE r`,
    { id: log.id, userId: log.userId }
  );
  if (log.repoId) {
    await runCypher(
      `MATCH (l:LogEntry {id: $id, userId: $userId}), (r:Repo {id: $repoId, userId: $userId})
       MERGE (l)-[:IN_REPO]->(r)`,
      { id: log.id, userId: log.userId, repoId: log.repoId }
    );
  }
  if (log.workItemId) {
    await runCypher(
      `MATCH (l:LogEntry {id: $id, userId: $userId}), (w:WorkItem {id: $workItemId, userId: $userId})
       MERGE (l)-[:ABOUT]->(w)`,
      { id: log.id, userId: log.userId, workItemId: log.workItemId }
    );
  }
  await syncTags(log.userId, log.id, "LogEntry", log.tags);
}

export async function syncNote(note: {
  id: string;
  userId: string;
  repoId?: string | null;
  title: string;
  tags: string[];
}) {
  await runCypher(
    `MERGE (n:Note {id: $id})
     SET n.title = $title, n.userId = $userId
     WITH n
     MERGE (d:Developer {id: $userId})
     ON CREATE SET d.userId = $userId
     MERGE (d)-[:WROTE]->(n)`,
    { id: note.id, userId: note.userId, title: note.title }
  );
  await runCypher(
    `MATCH (n:Note {id: $id, userId: $userId})-[r:DOCUMENTS]->(:Repo) DELETE r`,
    { id: note.id, userId: note.userId }
  );
  if (note.repoId) {
    await runCypher(
      `MATCH (n:Note {id: $id, userId: $userId}), (r:Repo {id: $repoId, userId: $userId})
       MERGE (n)-[:DOCUMENTS]->(r)`,
      { id: note.id, userId: note.userId, repoId: note.repoId }
    );
  }
  await syncTags(note.userId, note.id, "Note", note.tags);
}

async function syncTags(
  userId: string,
  nodeId: string,
  nodeLabel: "LogEntry" | "Note",
  tags: string[]
) {
  await runCypher(
    `MATCH (n:${nodeLabel} {id: $nodeId, userId: $userId})-[r:TAGGED]->(:Tag) DELETE r`,
    { nodeId, userId }
  );
  for (const tag of tags) {
    await runCypher(
      `MERGE (t:Tag {id: $tagId})
       SET t.name = $name, t.userId = $userId
       WITH t
       MATCH (n:${nodeLabel} {id: $nodeId, userId: $userId})
       MERGE (n)-[:TAGGED]->(t)`,
      { tagId: tagId(userId, tag), name: tag.toLowerCase(), userId, nodeId }
    );
  }
}

export async function removeGraphNode(
  label: "Repo" | "WorkItem" | "LogEntry" | "Note",
  id: string,
  userId: string
) {
  await runCypher(`MATCH (n:${label} {id: $id, userId: $userId}) DETACH DELETE n`, { id, userId });
}

interface RawNode {
  labels: string[];
  properties: Record<string, unknown>;
}

/** Fetch the whole knowledge graph for one user, shaped for force-graph rendering. */
export async function fetchGraph(userId: string): Promise<GraphData | null> {
  const rows = await runCypher<{
    n: RawNode;
    r: { type: string } | null;
    m: RawNode | null;
  }>(
    `MATCH (n {userId: $userId})
     OPTIONAL MATCH (n)-[r]->(m {userId: $userId})
     RETURN n, r, m`,
    { userId }
  );
  if (rows === null) return null;

  const nodes = new Map<string, GraphNode>();
  const links: GraphLink[] = [];
  const seenLinks = new Set<string>();

  const addNode = (raw: RawNode) => {
    const id = String(raw.properties.id);
    if (nodes.has(id)) return id;
    const label = raw.labels[0] ?? "Node";
    nodes.set(id, {
      id,
      label,
      name: String(
        raw.properties.name ??
          raw.properties.title ??
          raw.properties.snippet ??
          raw.properties.date ??
          id
      ),
      meta: raw.properties.date ? { date: String(raw.properties.date) } : undefined,
    });
    return id;
  };

  for (const row of rows) {
    const sourceId = addNode(row.n);
    if (row.m && row.r) {
      const targetId = addNode(row.m);
      const key = `${sourceId}|${row.r.type}|${targetId}`;
      if (!seenLinks.has(key)) {
        seenLinks.add(key);
        links.push({ source: sourceId, target: targetId, type: row.r.type });
      }
    }
  }

  return { nodes: [...nodes.values()], links };
}
