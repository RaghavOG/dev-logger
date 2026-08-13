import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { prisma } from "@/lib/prisma";
import { getAdoAuth, adoFetch, type AdoWorkItem, ADO_API_VERSION, mapAdoType, mapAdoStatus } from "@/lib/ado/client";

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const { searchParams } = request.nextUrl;
  const type = searchParams.get("type"); // "repo" | "tag" | "workItem" | "wikilink" | "all"
  const query = searchParams.get("q")?.trim() || "";

  const results: {
    repos?: Array<{ id: string; name: string }>;
    tags?: string[];
    workItems?: Array<{ id: string; externalRef: string | null; title: string; type: string; status: string; repoId: string | null }>;
    notes?: Array<{ id: string; title: string }>;
  } = {};

  if (!type || type === "repo" || type === "all") {
    results.repos = await prisma.repo.findMany({
      where: {
        userId,
        ...(query ? { name: { contains: query, mode: "insensitive" } } : {}),
      },
      take: 10,
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  }

  if (!type || type === "tag" || type === "all") {
    const logs = await prisma.logEntry.findMany({
      where: { userId },
      select: { tags: true },
      take: 100,
    });
    const tagSet = new Set<string>();
    for (const l of logs) {
      for (const t of l.tags) {
        if (!query || t.toLowerCase().includes(query.toLowerCase())) {
          tagSet.add(t);
        }
      }
    }
    results.tags = Array.from(tagSet).slice(0, 10);
  }

  if (!type || type === "workItem" || type === "all") {
    results.workItems = await prisma.workItem.findMany({
      where: {
        userId,
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: "insensitive" } },
                { externalRef: { contains: query } },
              ],
            }
          : {}),
      },
      take: 10,
      select: {
        id: true,
        externalRef: true,
        title: true,
        type: true,
        status: true,
        repoId: true,
      },
      orderBy: { updatedAt: "desc" },
    });

    // If query is a purely numeric ID (e.g. "12345") and not found locally, try live ADO lookup!
    if (results.workItems.length === 0 && /^\d+$/.test(query)) {
      try {
        const auth = await getAdoAuth(userId);
        if (auth) {
          const item = await adoFetch<AdoWorkItem>(
            auth,
            `/_apis/wit/workitems/${query}?api-version=${ADO_API_VERSION}&$expand=fields`
          );
          if (item?.fields) {
            results.workItems = [
              {
                id: `ado-${item.id}`,
                externalRef: String(item.id),
                title: item.fields["System.Title"],
                type: mapAdoType(item.fields["System.WorkItemType"]),
                status: mapAdoStatus(item.fields["System.State"]),
                repoId: null,
              },
            ];
          }
        }
      } catch {
        // Fallback gracefully if ADO PAT is not set or item not found
      }
    }
  }

  if (!type || type === "wikilink" || type === "all") {
    results.notes = await prisma.note.findMany({
      where: {
        userId,
        ...(query ? { title: { contains: query, mode: "insensitive" } } : {}),
      },
      take: 10,
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    });
  }

  return NextResponse.json(results);
});
