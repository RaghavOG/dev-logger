import { format, startOfYear, endOfYear } from "date-fns";
import { prisma } from "@/lib/prisma";

export interface AppraisalPacketInput {
  year?: number;
  quarter?: "Q1" | "Q2" | "Q3" | "Q4" | "FULL";
  startDate?: string;
  endDate?: string;
}

export interface AppraisalPacket {
  periodLabel: string;
  startDate: string;
  endDate: string;
  generatedAt: string;
  totals: {
    logsCount: number;
    workItemsClosed: number;
    bugsFixed: number;
    storiesShipped: number;
    reposImpacted: number;
    notesAuthored: number;
  };
  executiveSummary: string[];
  projects: Array<{
    name: string;
    description: string | null;
    logCount: number;
    completedItems: string[];
    recentHighlights: string[];
  }>;
  resolvedBlockers: string[];
  markdown: string;
}

export function getQuarterDateRange(year: number, quarter: "Q1" | "Q2" | "Q3" | "Q4" | "FULL") {
  if (quarter === "Q1") {
    return {
      start: new Date(`${year}-01-01T00:00:00.000Z`),
      end: new Date(`${year}-03-31T23:59:59.999Z`),
      label: `Q1 ${year} (Jan - Mar)`,
    };
  }
  if (quarter === "Q2") {
    return {
      start: new Date(`${year}-04-01T00:00:00.000Z`),
      end: new Date(`${year}-06-30T23:59:59.999Z`),
      label: `Q2 ${year} (Apr - Jun)`,
    };
  }
  if (quarter === "Q3") {
    return {
      start: new Date(`${year}-07-01T00:00:00.000Z`),
      end: new Date(`${year}-09-30T23:59:59.999Z`),
      label: `Q3 ${year} (Jul - Sep)`,
    };
  }
  if (quarter === "Q4") {
    return {
      start: new Date(`${year}-10-01T00:00:00.000Z`),
      end: new Date(`${year}-12-31T23:59:59.999Z`),
      label: `Q4 ${year} (Oct - Dec)`,
    };
  }
  return {
    start: new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0)),
    end: new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999)),
    label: `Full Year ${year}`,
  };
}

export async function generateAppraisalPacket(
  userId: string,
  input: AppraisalPacketInput = {}
): Promise<AppraisalPacket> {
  const currentYear = new Date().getFullYear();
  const year = input.year ?? currentYear;
  const quarter = input.quarter ?? "Q1";

  let start: Date;
  let end: Date;
  let periodLabel: string;

  if (input.startDate && input.endDate) {
    start = new Date(input.startDate);
    end = new Date(input.endDate);
    periodLabel = `${input.startDate} to ${input.endDate}`;
  } else {
    const range = getQuarterDateRange(year, quarter);
    start = range.start;
    end = range.end;
    periodLabel = range.label;
  }

  const [user, logs, workItems, repos, notes] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    }),
    prisma.logEntry.findMany({
      where: {
        userId,
        date: { gte: start, lte: end },
      },
      orderBy: { date: "asc" },
      include: {
        repo: { select: { id: true, name: true, description: true } },
        workItem: { select: { id: true, title: true, type: true, status: true, externalRef: true } },
      },
    }),
    prisma.workItem.findMany({
      where: {
        userId,
        updatedAt: { gte: start, lte: end },
      },
      include: { repo: { select: { name: true } } },
    }),
    prisma.repo.findMany({
      where: { userId },
      select: { id: true, name: true, description: true },
    }),
    prisma.note.findMany({
      where: {
        userId,
        updatedAt: { gte: start, lte: end },
      },
      include: { repo: { select: { name: true } } },
    }),
  ]);

  const userName = user?.name || user?.email || "Engineer";

  // Calculate breakdown numbers
  const closedItems = workItems.filter((w) => w.status === "DONE");
  const bugsFixed = closedItems.filter((w) => w.type === "BUG").length;
  const storiesShipped = closedItems.filter((w) => w.type === "STORY").length;

  // Group by repository
  const repoMap = new Map<
    string,
    {
      name: string;
      description: string | null;
      logs: typeof logs;
      items: typeof closedItems;
    }
  >();

  for (const log of logs) {
    const repoName = log.repo?.name || "Core Infrastructure / General";
    if (!repoMap.has(repoName)) {
      repoMap.set(repoName, {
        name: repoName,
        description: log.repo?.description || null,
        logs: [],
        items: [],
      });
    }
    repoMap.get(repoName)!.logs.push(log);
  }

  for (const item of closedItems) {
    const repoName = item.repo?.name || "Core Infrastructure / General";
    if (!repoMap.has(repoName)) {
      repoMap.set(repoName, {
        name: repoName,
        description: null,
        logs: [],
        items: [],
      });
    }
    repoMap.get(repoName)!.items.push(item);
  }

  // Extract resolved blockers & highlights
  const formatShortUtc = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

  const resolvedBlockers: string[] = [];
  for (const log of logs) {
    if (log.tags.includes("blocker") || log.tags.includes("fix") || log.tags.includes("resolved")) {
      resolvedBlockers.push(`${formatShortUtc(log.date)}: ${log.content}`);
    }
  }

  const projects = Array.from(repoMap.entries()).map(([, data]) => ({
    name: data.name,
    description: data.description,
    logCount: data.logs.length,
    completedItems: data.items.map((i) => (i.externalRef ? `#${i.externalRef} ${i.title}` : i.title)),
    recentHighlights: data.logs.slice(-5).map((l) => `${formatShortUtc(l.date)}: ${l.content}`),
  }));

  // Generate Executive Summary
  const executiveSummary = [
    `Shipped ${closedItems.length} total work items (${storiesShipped} user stories/features and ${bugsFixed} critical bug fixes).`,
    `Delivered continuous contributions across ${projects.length} distinct system repositories and shared modules.`,
    `Authored ${notes.length} engineering design documents, architectural RFCs, and operational runbooks.`,
    `Maintained steady engineering velocity with ${logs.length} logged development milestones and commits in this review cycle.`,
  ];

  // Construct Markdown Document
  const mdSections = [
    `# 🏆 Performance Review & Appraisal Packet`,
    `**Engineer:** ${userName}  `,
    `**Review Period:** ${periodLabel}  `,
    `**Generated:** ${format(new Date(), "EEEE, MMMM d, yyyy")} via DevLogger  `,
    `\n---\n`,
    `## 📊 Executive Summary & Key Metrics`,
    `- **Total Deliverables Completed:** ${closedItems.length} items`,
    `- **User Stories & Features Shipped:** ${storiesShipped}`,
    `- **Defects & Bugs Resolved:** ${bugsFixed}`,
    `- **Repositories Impacted:** ${projects.length}`,
    `- **Engineering Documentation & RFCs:** ${notes.length}`,
    `- **Total Logged Activity Units:** ${logs.length}`,
    `\n### Core Accomplishments`,
    ...executiveSummary.map((s) => `- ${s}`),
    `\n---\n`,
    `## 🚀 Project & Repository Deliverables`,
    ...projects.map((p) => {
      const itemsList = p.completedItems.length > 0
        ? p.completedItems.map((i) => `  - [x] ${i}`).join("\n")
        : `  - _No tagged work items — continuous maintenance & optimization_`;

      const highlightsList = p.recentHighlights.length > 0
        ? p.recentHighlights.map((h) => `  - ${h}`).join("\n")
        : `  - _General engineering operations_`;

      return `### 📁 ${p.name}\n${p.description ? `_${p.description}_\n\n` : ""}**Completed Items:**\n${itemsList}\n\n**Key Work Highlights:**\n${highlightsList}\n`;
    }),
    `\n---\n`,
    `## 🛠️ Resolved Blockers & Production Fixes`,
    ...(resolvedBlockers.length > 0
      ? resolvedBlockers.slice(0, 15).map((b) => `- ${b}`)
      : ["- Maintained clean delivery pipeline with zero long-standing blockers."]),
    `\n---\n`,
    `## 📝 Architectural Notes & Runbooks Authored`,
    ...(notes.length > 0
      ? notes.map((n) => `- **${n.title}** ${n.repo ? `_(${n.repo.name})_` : ""}`)
      : ["- _No standalone RFC notes logged in this period._"]),
    `\n---\n`,
    `_Generated automatically by DevLogger — verified engineering activity journal._`,
  ];

  return {
    periodLabel,
    startDate: format(start, "yyyy-MM-dd"),
    endDate: format(end, "yyyy-MM-dd"),
    generatedAt: new Date().toISOString(),
    totals: {
      logsCount: logs.length,
      workItemsClosed: closedItems.length,
      bugsFixed,
      storiesShipped,
      reposImpacted: projects.length,
      notesAuthored: notes.length,
    },
    executiveSummary,
    projects,
    resolvedBlockers: resolvedBlockers.slice(0, 20),
    markdown: mdSections.join("\n"),
  };
}
