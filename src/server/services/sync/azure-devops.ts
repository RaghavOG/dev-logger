import { prisma } from "@/lib/prisma";
import { htmlToText, upsertSyncedRepo, upsertSyncedWorkItem } from "./common";
import {
  ADO_API_VERSION,
  ADO_WORK_ITEM_FIELDS,
  adoFetch,
  adoWorkItemUrl,
  extractDisplayName,
  fetchAdoComments,
  mapAdoStatus,
  mapAdoType,
  parseAdoTags,
  type AdoAuth,
  type AdoWorkItem,
} from "@/lib/ado/client";

const MAX_WORK_ITEMS = 300;
const BATCH_SIZE = 200;

interface AdoProject {
  id: string;
  name: string;
  url: string;
}

interface AdoRepo {
  id: string;
  name: string;
  webUrl: string;
  project: { name: string };
}

function adoItemToInput(
  auth: AdoAuth,
  userId: string,
  item: AdoWorkItem,
  projectRepoIds: Map<string, string>,
  commentsJson?: any
) {
  const project = item.fields["System.TeamProject"];
  const adoState = item.fields["System.State"];
  const adoType = item.fields["System.WorkItemType"];

  return {
    userId,
    source: "AZURE_DEVOPS" as const,
    externalRef: String(item.id),
    title: item.fields["System.Title"],
    description: item.fields["System.Description"]
      ? htmlToText(item.fields["System.Description"])
      : null,
    url: adoWorkItemUrl(auth.org, project, item.id),
    type: mapAdoType(adoType),
    status: mapAdoStatus(adoState),
    repoId: projectRepoIds.get(project),
    projectName: project,
    adoState,
    adoType,
    iterationPath: item.fields["System.IterationPath"] ?? null,
    areaPath: item.fields["System.AreaPath"] ?? null,
    priority: item.fields["Microsoft.VSTS.Common.Priority"] ?? null,
    adoTags: parseAdoTags(item.fields["System.Tags"]),
    reproSteps: item.fields["Microsoft.VSTS.TCM.ReproSteps"]
      ? htmlToText(item.fields["Microsoft.VSTS.TCM.ReproSteps"])
      : null,
    acceptanceCriteria: item.fields["Microsoft.VSTS.Common.AcceptanceCriteria"]
      ? htmlToText(item.fields["Microsoft.VSTS.Common.AcceptanceCriteria"])
      : null,
    severity: item.fields["Microsoft.VSTS.Common.Severity"] ?? null,
    assignedTo: extractDisplayName(item.fields["System.AssignedTo"]),
    createdBy: extractDisplayName(item.fields["System.CreatedBy"]),
    devOwner: item.fields["Custom.DevOwner"] ?? null,
    qaOwner: item.fields["Custom.QAOwner"] ?? null,
    boardColumn: item.fields["System.BoardColumn"] ?? null,
    commentsJson,
  };
}

async function importWorkItemsByWiql(
  auth: AdoAuth,
  userId: string,
  query: string,
  projectRepoIds: Map<string, string>
) {
  const wiql = await adoFetch<{ workItems: { id: number }[] }>(
    auth,
    `/_apis/wit/wiql?api-version=${ADO_API_VERSION}&$top=${MAX_WORK_ITEMS}`,
    {
      method: "POST",
      body: JSON.stringify({ query }),
    }
  );

  const ids = wiql.workItems.map((w) => w.id);
  let itemCount = 0;

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const { value: items } = await adoFetch<{ value: AdoWorkItem[] }>(
      auth,
      `/_apis/wit/workitemsbatch?api-version=${ADO_API_VERSION}`,
      {
        method: "POST",
        body: JSON.stringify({
          ids: ids.slice(i, i + BATCH_SIZE),
          fields: [...ADO_WORK_ITEM_FIELDS],
        }),
      }
    );

    for (const item of items) {
      await upsertSyncedWorkItem(adoItemToInput(auth, userId, item, projectRepoIds));
      itemCount++;
    }
  }

  return itemCount;
}

/**
 * Import Azure DevOps projects, git repos, and work items assigned to @Me.
 * Projects become first-class repos so work items always have a home.
 */
export async function syncAzureDevops(
  userId: string,
  token: string,
  org: string,
  auth: "bearer" | "pat" = "bearer"
) {
  const adoAuth: AdoAuth = { token, org, auth };
  const projectRepoIds = new Map<string, string>();
  let repoCount = 0;

  // 1. Team projects — primary workspace for ADO work items
  const { value: projects } = await adoFetch<{ value: AdoProject[] }>(
    adoAuth,
    `/_apis/projects?api-version=${ADO_API_VERSION}&$top=100`
  );

  for (const project of projects) {
    const repo = await upsertSyncedRepo({
      userId,
      source: "AZURE_DEVOPS",
      externalId: `project:${project.id}`,
      name: project.name,
      description: "Azure DevOps project",
      url: project.url,
    });
    projectRepoIds.set(project.name, repo.id);
    repoCount++;
  }

  // 2. Git repositories (nested under project/name)
  const { value: adoRepos } = await adoFetch<{ value: AdoRepo[] }>(
    adoAuth,
    `/_apis/git/repositories?api-version=${ADO_API_VERSION}`
  );

  for (const adoRepo of adoRepos) {
    await upsertSyncedRepo({
      userId,
      source: "AZURE_DEVOPS",
      externalId: adoRepo.id,
      name: `${adoRepo.project.name}/${adoRepo.name}`,
      url: adoRepo.webUrl,
    });
    repoCount++;
  }

  // 3. Work items assigned to me (active + recently changed)
  const assignedQuery =
    "SELECT [System.Id] FROM WorkItems WHERE [System.AssignedTo] = @Me ORDER BY [System.ChangedDate] DESC";

  const activeQuery =
    "SELECT [System.Id] FROM WorkItems WHERE [System.AssignedTo] = @Me AND [System.State] NOT IN ('Closed', 'Done', 'Removed', 'Resolved') ORDER BY [System.ChangedDate] DESC";

  const assignedCount = await importWorkItemsByWiql(
    adoAuth,
    userId,
    assignedQuery,
    projectRepoIds
  );
  const activeCount = await importWorkItemsByWiql(
    adoAuth,
    userId,
    activeQuery,
    projectRepoIds
  );

  return {
    repos: repoCount,
    workItems: Math.max(assignedCount, activeCount),
    projects: projects.length,
  };
}

/** Fetch a single work item from ADO and upsert locally with discussion comments. */
export async function fetchAndUpsertAdoWorkItem(
  auth: AdoAuth,
  userId: string,
  workItemId: number
) {
  const item = await adoFetch<AdoWorkItem>(
    auth,
    `/_apis/wit/workitems/${workItemId}?api-version=${ADO_API_VERSION}&$expand=fields`
  );

  const project = item.fields["System.TeamProject"];
  const comments = await fetchAdoComments(auth, project, workItemId);
  const formattedComments = comments.map((c) => ({
    id: c.id,
    author: c.createdBy?.displayName || "Unknown",
    text: htmlToText(c.text),
    date: c.createdDate,
  }));

  const projectRepoIds = new Map<string, string>();
  const existingRepo = await prisma.repo.findFirst({
    where: { userId, source: "AZURE_DEVOPS", name: project },
    select: { id: true },
  });
  if (existingRepo) projectRepoIds.set(project, existingRepo.id);

  return upsertSyncedWorkItem(
    adoItemToInput(auth, userId, item, projectRepoIds, formattedComments)
  );
}
