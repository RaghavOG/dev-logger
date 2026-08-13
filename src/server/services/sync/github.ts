import { upsertSyncedRepo, upsertSyncedWorkItem } from "./common";
import type { WorkItemStatus, WorkItemType } from "@/generated/prisma/enums";

const GITHUB_API = "https://api.github.com";
const PAGE_SIZE = 100;
const MAX_PAGES = 3;

interface GithubRepo {
  id: number;
  full_name: string;
  description: string | null;
  html_url: string;
}

interface GithubIssue {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  state: "open" | "closed";
  labels: { name: string }[];
  pull_request?: unknown;
  repository?: { id: number; full_name: string };
}

async function githubFetch<T>(token: string, path: string): Promise<T> {
  const response = await fetch(`${GITHUB_API}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  if (!response.ok) {
    throw new Error(`GitHub API ${path} failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

function issueType(labels: { name: string }[]): WorkItemType {
  const names = labels.map((l) => l.name.toLowerCase());
  if (names.some((n) => n.includes("bug"))) return "BUG";
  if (names.some((n) => n.includes("story") || n.includes("feature") || n.includes("enhancement")))
    return "STORY";
  return "TASK";
}

/**
 * Import the user's repositories and the issues assigned to them,
 * using the OAuth token captured at sign-in.
 */
export async function syncGithub(userId: string, token: string) {
  let repoCount = 0;
  const repoIdByFullName = new Map<string, string>();

  for (let page = 1; page <= MAX_PAGES; page++) {
    const repos = await githubFetch<GithubRepo[]>(
      token,
      `/user/repos?per_page=${PAGE_SIZE}&page=${page}&sort=pushed`
    );
    for (const ghRepo of repos) {
      const repo = await upsertSyncedRepo({
        userId,
        source: "GITHUB",
        externalId: String(ghRepo.id),
        name: ghRepo.full_name,
        description: ghRepo.description,
        url: ghRepo.html_url,
      });
      repoIdByFullName.set(ghRepo.full_name, repo.id);
      repoCount++;
    }
    if (repos.length < PAGE_SIZE) break;
  }

  // Issues assigned to the user across all repos they can see.
  let itemCount = 0;
  const issues = await githubFetch<GithubIssue[]>(
    token,
    `/issues?filter=assigned&state=all&per_page=${PAGE_SIZE}`
  );
  for (const issue of issues) {
    if (issue.pull_request) continue;
    const repoFullName = issue.repository?.full_name;
    await upsertSyncedWorkItem({
      userId,
      source: "GITHUB",
      externalRef: repoFullName ? `${repoFullName}#${issue.number}` : `#${issue.number}`,
      title: issue.title,
      description: issue.body,
      url: issue.html_url,
      type: issueType(issue.labels),
      status: (issue.state === "closed" ? "DONE" : "OPEN") as WorkItemStatus,
      repoId: repoFullName ? repoIdByFullName.get(repoFullName) : undefined,
    });
    itemCount++;
  }

  return { repos: repoCount, workItems: itemCount };
}
