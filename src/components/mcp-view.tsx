"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiKeysManager } from "@/components/api-keys-manager";
import { useToast } from "@/components/toast-provider";

interface ToolItem {
  name: string;
  category: "Recall & Search" | "Logging & Notes" | "Sync & Standup";
  description: string;
  params: string[];
  examplePrompt: string;
}

const MCP_TOOLS: ToolItem[] = [
  {
    name: "devlogger_get_logs",
    category: "Recall & Search",
    description: "Fetch recent daily work logs, bug fixes, merged PRs, and decisions with date & repo filters.",
    params: ["limit (optional)", "repoName (optional)", "fromDate (optional)", "toDate (optional)"],
    examplePrompt: "What did I work on in the auth-service repo last week?",
  },
  {
    name: "devlogger_search",
    category: "Recall & Search",
    description: "Semantic & dense vector search across all logs, architectural notes, tickets, and knowledge base.",
    params: ["query (required)", "limit (optional)"],
    examplePrompt: "Search our dev logs for how we resolved the JWT token expiry bug.",
  },
  {
    name: "devlogger_ask_ai",
    category: "Recall & Search",
    description: "Ask DevLogger's citation-backed RAG engine a natural language question grounded in past logs.",
    params: ["question (required)", "repoName (optional)"],
    examplePrompt: "Summarize all backend changes shipped in payment-gateway during the last sprint.",
  },
  {
    name: "devlogger_query_ticket",
    category: "Recall & Search",
    description: "Look up Azure DevOps or GitHub story details, full description, and linked daily logs.",
    params: ["ticketRefOrTitle (required)"],
    examplePrompt: "Look up context and linked work for story #10492.",
  },
  {
    name: "devlogger_get_knowledge_graph",
    category: "Recall & Search",
    description: "Retrieve full 2D Neo4j knowledge graph nodes, repos, tags, and relations.",
    params: [],
    examplePrompt: "Show me all repositories and tickets connected to the auth-service node.",
  },
  {
    name: "devlogger_log_work",
    category: "Logging & Notes",
    description: "Record a new daily work log entry directly from AI chat with auto-embedding and Neo4j sync.",
    params: ["content (required)", "repoName (optional)", "ticketRef (optional)", "tags (optional)", "date (optional)"],
    examplePrompt: "Log my work: 'Fixed redis connection timeout in auth-service #10492' under repo auth-service.",
  },
  {
    name: "devlogger_update_log",
    category: "Logging & Notes",
    description: "Update an existing log entry's text, tags, or repo assignment.",
    params: ["id (required)", "content (optional)", "repoName (optional)", "tags (optional)"],
    examplePrompt: "Update my log #clxx99 with tags ['redis', 'hotfix'].",
  },
  {
    name: "devlogger_delete_log",
    category: "Logging & Notes",
    description: "Delete a log entry and detach its node from the knowledge graph.",
    params: ["logId (required)"],
    examplePrompt: "Delete log entry #clx123abc.",
  },
  {
    name: "devlogger_create_note",
    category: "Logging & Notes",
    description: "Save an architectural note, decision record, or system incident debugging guide.",
    params: ["title (required)", "content (required)", "repoName (optional)", "tags (optional)"],
    examplePrompt: "Save a note: 'Auth Service Architecture RFC' explaining the new OAuth token refresh flow.",
  },
  {
    name: "devlogger_list_notes",
    category: "Logging & Notes",
    description: "List recent architectural documents, RFCs, and engineering runbooks.",
    params: ["repoName (optional)"],
    examplePrompt: "List all notes and runbooks written for user-service.",
  },
  {
    name: "devlogger_generate_standup",
    category: "Sync & Standup",
    description: "Auto-compile formatted 3-bullet daily standup from yesterday's logs & active tickets.",
    params: [],
    examplePrompt: "Generate my daily standup update for today's scrum.",
  },
  {
    name: "devlogger_sync_ado",
    category: "Sync & Standup",
    description: "Trigger an automated 1-click sync of assigned Azure DevOps work items & repositories.",
    params: [],
    examplePrompt: "Sync my latest assigned Azure DevOps tickets.",
  },
  {
    name: "devlogger_list_repos",
    category: "Sync & Standup",
    description: "List all tracked repositories, ticket counts, and recent activity levels.",
    params: [],
    examplePrompt: "List all my tracked repositories and open tasks.",
  },
  {
    name: "devlogger_get_stats",
    category: "Sync & Standup",
    description: "Get dashboard metrics: streaks, active days, and work item breakdowns.",
    params: [],
    examplePrompt: "What is my current logging streak and velocity this month?",
  },
];

export function McpView() {
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlTab = searchParams.get("tab") as "remote" | "cursor_local" | "vscode_local" | "claude_local" | null;
  const initialTab = urlTab && ["remote", "cursor_local", "vscode_local", "claude_local"].includes(urlTab)
    ? urlTab
    : "remote";

  const [activeTab, setActiveTab] = useState<"remote" | "cursor_local" | "vscode_local" | "claude_local">(initialTab);
  const [copied, setCopied] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");

  useEffect(() => {
    if (urlTab && ["remote", "cursor_local", "vscode_local", "claude_local"].includes(urlTab) && urlTab !== activeTab) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  const handleTabChange = (tab: "remote" | "cursor_local" | "vscode_local" | "claude_local") => {
    setActiveTab(tab);
    router.replace(`/mcp?tab=${tab}`, { scroll: false });
  };

  const remoteEndpointConfig = JSON.stringify(
    {
      mcpServers: {
        devlogger: {
          command: "npx",
          args: ["-y", "tsx", "src/mcp/index.ts"],
          env: {
            DEVLOGGER_URL: "https://devlogger.yourcompany.com",
            DEVLOGGER_API_KEY: "dl_live_xxxxxxxxxxxxxxxx",
          },
        },
      },
    },
    null,
    2
  );

  const localCursorConfig = JSON.stringify(
    {
      mcpServers: {
        devlogger: {
          command: "npx",
          args: ["-y", "tsx", "src/mcp/index.ts"],
          cwd: "/Users/raghavsingla/Desktop/code/dev-logger",
        },
      },
    },
    null,
    2
  );

  const localVscodeConfig = JSON.stringify(
    {
      "mcp.servers": {
        devlogger: {
          command: "npx",
          args: ["-y", "tsx", "${workspaceFolder}/src/mcp/index.ts"],
        },
      },
    },
    null,
    2
  );

  const localClaudeConfig = JSON.stringify(
    {
      mcpServers: {
        devlogger: {
          command: "npx",
          args: ["-y", "tsx", "/Users/raghavsingla/Desktop/code/dev-logger/src/mcp/index.ts"],
        },
      },
    },
    null,
    2
  );

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    showToast("Configuration copied to clipboard!", "success");
    setTimeout(() => setCopied(null), 2000);
  };

  const filteredTools = activeCategory === "All"
    ? MCP_TOOLS
    : MCP_TOOLS.filter((t) => t.category === activeCategory);

  const activeSnippet = activeTab === "remote"
    ? remoteEndpointConfig
    : activeTab === "cursor_local"
    ? localCursorConfig
    : activeTab === "vscode_local"
    ? localVscodeConfig
    : localClaudeConfig;

  return (
    <div className="w-full min-w-0 max-w-full space-y-8 animate-fade-up">
      {/* Header Banner */}
      <div className="card p-6 sm:p-8 bg-gradient-to-br from-accent/10 via-surface to-accent-2/10 border-accent/30 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-soft px-3 py-0.5 text-xs text-accent font-semibold mb-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Model Context Protocol (MCP) Server Active</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl truncate">
              Connect DevLogger to your AI IDE
            </h1>
            <p className="text-sm text-muted max-w-2xl leading-relaxed">
              Give <strong>Cursor</strong>, <strong>Claude Desktop</strong>, <strong>VS Code</strong>, and <strong>Antigravity</strong> instant access to your daily logs, bug fixes, Azure DevOps tickets, and Neo4j knowledge graph.
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => copyToClipboard("npm run mcp", "cli-cmd")}
              className="btn-ghost text-xs font-mono py-1.5 px-3 hover:border-accent"
            >
              <span>{copied === "cli-cmd" ? "Copied! ✓" : "$ npm run mcp"}</span>
            </button>
            <span className="text-[11px] text-muted">14 MCP Tools Ready</span>
          </div>
        </div>
      </div>

      {/* ────────────────── Integration Configuration Tabs ────────────────── */}
      <section className="card p-6 min-w-0">
        <div className="flex flex-col gap-3 border-b border-border-soft pb-4 mb-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-base font-semibold tracking-tight">IDE Setup & Client Configs</span>
            <span className="text-xs text-muted font-mono hidden sm:inline-block">JSON-RPC / stdio</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-1.5 rounded-xl border border-border-soft bg-surface-2 p-1 text-xs">
            <button
              type="button"
              onClick={() => handleTabChange("remote")}
              className={`rounded-lg py-2 px-3 text-center font-medium transition-colors ${
                activeTab === "remote"
                  ? "bg-surface text-accent shadow-sm font-semibold border border-accent/20"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Remote API (Recommended)
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("cursor_local")}
              className={`rounded-lg py-2 px-3 text-center font-medium transition-colors ${
                activeTab === "cursor_local"
                  ? "bg-surface text-accent shadow-sm font-semibold border border-accent/20"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Cursor IDE
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("vscode_local")}
              className={`rounded-lg py-2 px-3 text-center font-medium transition-colors ${
                activeTab === "vscode_local"
                  ? "bg-surface text-accent shadow-sm font-semibold border border-accent/20"
                  : "text-muted hover:text-foreground"
              }`}
            >
              VS Code / Copilot
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("claude_local")}
              className={`rounded-lg py-2 px-3 text-center font-medium transition-colors ${
                activeTab === "claude_local"
                  ? "bg-surface text-accent shadow-sm font-semibold border border-accent/20"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Claude Desktop
            </button>
          </div>
        </div>

        {/* Config Snippet Box */}
        <div className="relative min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 text-xs text-muted font-mono">
            <span className="truncate">
              {activeTab === "remote" && "Standard Remote Setup (Endpoint URL + API Key)"}
              {activeTab === "cursor_local" && "File: .cursor/mcp.json (Local monorepo only)"}
              {activeTab === "vscode_local" && "File: .vscode/settings.json (Local monorepo only)"}
              {activeTab === "claude_local" && "File: ~/Library/Application Support/Claude/claude_desktop_config.json"}
            </span>
            <button
              type="button"
              onClick={() => copyToClipboard(activeSnippet, "config-tab")}
              className="btn-primary py-1 px-3 text-xs shrink-0 self-start sm:self-auto"
            >
              {copied === "config-tab" ? "Copied to Clipboard! ✓" : "Copy Configuration"}
            </button>
          </div>

          <pre className="rounded-xl border border-border-soft bg-surface-2 p-4 font-mono text-xs text-foreground overflow-x-auto">
            {activeSnippet}
          </pre>
        </div>
      </section>

      {/* ────────────────── API Keys Management ────────────────── */}
      <ApiKeysManager />

      {/* ────────────────── Tool Catalog (14 Tools) ────────────────── */}
      <section className="space-y-4 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Exposed MCP Tool Catalog</h2>
            <p className="text-xs text-muted">All 14 tools callable by your AI assistant in natural language</p>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {["All", "Recall & Search", "Logging & Notes", "Sync & Standup"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeCategory === cat
                    ? "bg-accent text-white"
                    : "border border-border-soft bg-surface text-muted hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
          {filteredTools.map((t) => (
            <div key={t.name} className="card card-hover p-5 space-y-3 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-accent truncate">{t.name}</span>
                    <span className="tag text-[9px] shrink-0">{t.category}</span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{t.description}</p>
                </div>
              </div>

              {t.params.length > 0 && (
                <div className="flex flex-wrap gap-1 text-[10px] font-mono text-muted">
                  <span className="text-foreground font-medium">Params:</span>
                  {t.params.map((p) => (
                    <span key={p} className="rounded bg-surface-2 px-1.5 py-0.5 border border-border-soft">
                      {p}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-border-soft flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-mono text-[11px] text-muted italic">
                  &quot;{t.examplePrompt}&quot;
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(t.examplePrompt, t.name)}
                  className="btn-ghost py-0.5 px-2 text-[10px] shrink-0 text-accent hover:border-accent"
                >
                  {copied === t.name ? "Copied! ✓" : "Copy Prompt"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
