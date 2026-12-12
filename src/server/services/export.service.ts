import { format } from "date-fns";
import { formatUtcDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export async function exportLogsMarkdown(userId: string, repoId?: string) {
  const logs = await prisma.logEntry.findMany({
    where: { userId, ...(repoId ? { repoId } : {}) },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    include: {
      repo: { select: { name: true } },
      workItem: { select: { title: true, type: true } },
    },
    omit: { embedding: true },
  });

  const lines = ["# DevLogger export", "", `Generated: ${format(new Date(), "yyyy-MM-dd HH:mm")}`, ""];

  let currentDate = "";
  for (const log of logs) {
    const dateStr = formatUtcDate(log.date);
    if (dateStr !== currentDate) {
      currentDate = dateStr;
      lines.push(`## ${dateStr}`, "");
    }
    const meta: string[] = [];
    if (log.repo) meta.push(`repo: ${log.repo.name}`);
    if (log.workItem) meta.push(`${log.workItem.type}: ${log.workItem.title}`);
    if (log.tags.length) meta.push(`tags: ${log.tags.join(", ")}`);
    if (meta.length) lines.push(`*${meta.join(" · ")}*`);
    lines.push(log.content, "");
  }

  return lines.join("\n");
}

export async function exportLogsJson(userId: string, repoId?: string) {
  return prisma.logEntry.findMany({
    where: { userId, ...(repoId ? { repoId } : {}) },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    include: {
      repo: { select: { id: true, name: true } },
      workItem: { select: { id: true, title: true, type: true, status: true } },
    },
    omit: { embedding: true },
  });
}
