// DTO shapes returned by the API routes, shared by client components.

export type WorkItemType = "BUG" | "STORY" | "TASK";
export type WorkItemStatus = "OPEN" | "IN_PROGRESS" | "DONE";

export type ItemSource = "MANUAL" | "GITHUB" | "AZURE_DEVOPS";

export interface RepoDto {
  id: string;
  name: string;
  description: string | null;
  url: string | null;
  source?: ItemSource;
  createdAt: string;
  _count: { logs: number; notes: number; workItems: number };
}

export interface WorkItemDto {
  id: string;
  title: string;
  description: string | null;
  url: string | null;
  type: WorkItemType;
  status: WorkItemStatus;
  source?: ItemSource;
  externalRef: string | null;
  repoId: string | null;
  repo: { id: string; name: string } | null;
  projectName?: string | null;
  adoState?: string | null;
  adoType?: string | null;
  iterationPath?: string | null;
  areaPath?: string | null;
  priority?: number | null;
  adoTags?: string[];
  reproSteps?: string | null;
  acceptanceCriteria?: string | null;
  severity?: string | null;
  assignedTo?: string | null;
  createdBy?: string | null;
  devOwner?: string | null;
  qaOwner?: string | null;
  parentId?: string | null;
  boardColumn?: string | null;
  commentsJson?: Array<{ id: number | string; text: string; author: string; date: string }> | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdoPullRequestDto {
  id: number;
  title: string;
  description: string | null;
  status: string;
  author: string;
  sourceBranch: string;
  targetBranch: string;
  repoName: string;
  url: string;
  createdAt: string;
}

export interface LogDto {
  id: string;
  content: string;
  date: string;
  tags: string[];
  createdAt: string;
  repo: { id: string; name: string } | null;
  workItem: {
    id: string;
    title: string;
    type: WorkItemType;
    status: WorkItemStatus;
  } | null;
}

export interface NoteDto {
  id: string;
  title: string;
  content: string;
  tags: string[];
  repoId: string | null;
  repo: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuerySourceDto {
  kind: "log" | "note" | "workItem";
  id: string;
  title: string;
  date?: string;
  repoName?: string;
}

export interface QueryResultDto {
  conversationId: string;
  userMessageId: string;
  assistantMessageId: string;
  answer: string;
  sources: QuerySourceDto[];
  model?: string;
  modelId?: string;
}

export interface ConversationSummaryDto {
  id: string;
  title: string;
  repoId: string | null;
  chatModelId: string | null;
  createdAt: string;
  updatedAt: string;
  repo: { name: string } | null;
  _count: { messages: number };
}

export interface ChatMessageDto {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: QuerySourceDto[];
  model?: string | null;
  createdAt: string;
}

export interface ConversationDetailDto {
  id: string;
  title: string;
  repoId: string | null;
  chatModelId: string | null;
  repo: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessageDto[];
}

export interface ModelsResponseDto {
  chat: Array<{ id: string; label: string; model: string }>;
  embedding: Array<{ id: string; label: string; model: string }>;
  defaultChatModelId: string | null;
  defaultEmbeddingModelId: string | null;
  providerConfigured: boolean;
}

export interface IntegrationStatusDto {
  postgres: boolean;
  neo4j: boolean;
  llm: boolean;
  embeddings: boolean;
  githubAuth: boolean;
  microsoftAuth: boolean;
  azureDevops: boolean;
}

export interface EngagementStatsDto {
  streak: {
    currentStreak: number;
    longestStreak: number;
    loggedToday: boolean;
    todayCount: number;
    streakAtRisk: boolean;
    lastLoggedDate: string | null;
  };
  milestones: Array<{
    id: string;
    label: string;
    achieved: boolean;
    progress: number;
    target: number;
  }>;
  nextMilestone: {
    id: string;
    label: string;
    achieved: boolean;
    progress: number;
    target: number;
  } | null;
  totalLogs: number;
  thisWeekCount: number;
}

export interface DashboardStatsDto {
  totals: {
    logs: number;
    repos: number;
    workItems: number;
    notes: number;
    openWorkItems: number;
    doneWorkItems: number;
  };
  recentLogs: Array<{
    id: string;
    content: string;
    date: string;
    repoName: string | null;
  }>;
  activityByDay: Array<{ date: string; count: number }>;
  topRepos: Array<{ name: string; logCount: number }>;
  workItemsByType: { BUG: number; STORY: number; TASK: number };
}

export interface SearchHitDto {
  kind: "log" | "note" | "workItem";
  id: string;
  title: string;
  snippet: string;
  date?: string;
  repoName?: string;
  score: number;
}

export interface GraphNodeDto {
  id: string;
  label: string;
  name: string;
  meta?: Record<string, string>;
}

export interface GraphLinkDto {
  source: string;
  target: string;
  type: string;
}

export interface GraphDataDto {
  nodes: GraphNodeDto[];
  links: GraphLinkDto[];
}

export interface AdoStatusDto {
  configured: boolean;
  org: string | null;
  authMethod: "oauth" | "pat" | null;
  totals: {
    workItems: number;
    open: number;
    inProgress: number;
    done: number;
    projects: number;
  };
  projects: string[];
  iterations: string[];
  currentIteration: string | null;
  activeItems: number;
}

export interface WeeklyRecapDto {
  weekStart: string;
  weekEnd: string;
  logsThisWeek: number;
  activeRepos: number;
  adoItemsClosed: number;
  currentStreak: number;
  longestStreak: number;
  topProject: string | null;
}

export interface StandupDto {
  markdown: string;
  plain: string;
  generatedAt: string;
}
