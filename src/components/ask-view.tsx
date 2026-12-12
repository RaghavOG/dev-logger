"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/toast-provider";
import { MarkdownContent } from "@/components/markdown-content";
import type {
  ChatMessageDto,
  ConversationDetailDto,
  ConversationSummaryDto,
  ModelsResponseDto,
  QueryResultDto,
  RepoDto,
} from "@/types/api";

const MODEL_STORAGE_KEY = "devlogger-chat-model";
const CONVERSATION_STORAGE_KEY = "devlogger-active-conversation";

const SUGGESTED_PROMPTS = [
  "What did I work on recently?",
  "Summarize bugs and tasks I worked on",
  "Which repos or areas have I logged the most work in?",
  "Did I ever fix an authentication or caching issue?",
];

export function AskView() {
  const { showToast } = useToast();
  const [conversations, setConversations] = useState<ConversationSummaryDto[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [title, setTitle] = useState("New chat");
  const [draft, setDraft] = useState("");
  const [repoId, setRepoId] = useState("");
  const [chatModelId, setChatModelId] = useState("");
  const [models, setModels] = useState<ModelsResponseDto | null>(null);
  const [repos, setRepos] = useState<RepoDto[]>([]);
  const [busy, setBusy] = useState(false);
  const [agentStage, setAgentStage] = useState<string | null>(null);
  const [loadingConv, setLoadingConv] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync ref with state
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const refreshList = useCallback(async () => {
    try {
      setConversations(await api<ConversationSummaryDto[]>("/api/conversations"));
    } catch {
      /* ignore */
    }
  }, []);

  const loadConversation = useCallback(async (id: string) => {
    setLoadingConv(true);
    try {
      const detail = await api<ConversationDetailDto>(`/api/conversations/${id}`);
      setActiveId(detail.id);
      activeIdRef.current = detail.id;
      setTitle(detail.title);
      setMessages(detail.messages);
      if (detail.repoId) setRepoId(detail.repoId);
      if (detail.chatModelId) setChatModelId(detail.chatModelId);
      localStorage.setItem(CONVERSATION_STORAGE_KEY, id);
    } finally {
      setLoadingConv(false);
    }
  }, []);

  useEffect(() => {
    refreshList();
    api<RepoDto[]>("/api/repos").then(setRepos).catch(() => {});
    api<ModelsResponseDto>("/api/models")
      .then((m) => {
        setModels(m);
        const saved = localStorage.getItem(MODEL_STORAGE_KEY);
        if (saved && m.chat.some((c) => c.id === saved)) {
          setChatModelId(saved);
        } else if (m.defaultChatModelId) {
          setChatModelId(m.defaultChatModelId);
        }
      })
      .catch(() => {});

    const savedConv = localStorage.getItem(CONVERSATION_STORAGE_KEY);
    if (savedConv) loadConversation(savedConv).catch(() => setActiveId(null));
  }, [refreshList, loadConversation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const startNewChat = () => {
    setActiveId(null);
    activeIdRef.current = null;
    setMessages([]);
    setTitle("New chat");
    setDraft("");
    localStorage.removeItem(CONVERSATION_STORAGE_KEY);
    textareaRef.current?.focus();
  };

  const send = async (text?: string) => {
    const question = (text ?? draft).trim();
    if (!question || busy) return;
    setDraft("");

    const currentConvId = activeIdRef.current;

    const optimisticUser: ChatMessageDto = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: question,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setBusy(true);
    setAgentStage("Planning hybrid search...");

    try {
      const response = await fetch("/api/query/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          conversationId: currentConvId ?? undefined,
          repoId: repoId || undefined,
          chatModelId: chatModelId || undefined,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Stream request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalResult: QueryResultDto | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const eventLine = frame.split("\n").find((l) => l.startsWith("event:"));
          const dataLine = frame.split("\n").find((l) => l.startsWith("data:"));
          if (!eventLine || !dataLine) continue;
          const eventName = eventLine.slice(6).trim();
          const payload = JSON.parse(dataLine.slice(5).trim());

          if (eventName === "progress" && payload.message) {
            setAgentStage(payload.message);
          } else if (eventName === "done") {
            finalResult = payload as QueryResultDto;
          } else if (eventName === "error") {
            throw new Error(payload.error || "Agentic RAG error");
          }
        }
      }

      if (!finalResult) {
        throw new Error("Stream ended without a final response");
      }

      const result = finalResult;

      setActiveId(result.conversationId);
      activeIdRef.current = result.conversationId;
      localStorage.setItem(CONVERSATION_STORAGE_KEY, result.conversationId);

      const assistant: ChatMessageDto = {
        id: result.assistantMessageId,
        role: "assistant",
        content: result.answer,
        sources: result.sources,
        model: result.model,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        { ...optimisticUser, id: result.userMessageId },
        assistant,
      ]);

      if (!currentConvId) {
        setTitle(question.length > 56 ? `${question.slice(0, 56)}…` : question);
      }
      refreshList();
    } catch (e) {
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        optimisticUser,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: `Something went wrong: ${e instanceof Error ? e.message : "unknown error"}`,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setBusy(false);
      setAgentStage(null);
      textareaRef.current?.focus();
    }
  };

  const deleteConv = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this conversation?")) return;
    try {
      await api(`/api/conversations/${id}`, { method: "DELETE" });
      if (activeId === id) startNewChat();
      refreshList();
    } catch (err) {
      console.error("[ask] failed to delete conversation:", err);
    }
  };

  const onModelChange = (id: string) => {
    setChatModelId(id);
    localStorage.setItem(MODEL_STORAGE_KEY, id);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-[480px] gap-0 overflow-hidden rounded-xl border border-border-soft bg-surface/40">
      {/* Conversation sidebar */}
      <aside
        className={`flex shrink-0 flex-col border-r border-border-soft bg-surface/80 transition-all duration-300 ${
          sidebarOpen ? "w-64" : "w-0 overflow-hidden border-r-0"
        }`}
      >
        <div className="flex items-center gap-2 border-b border-border-soft p-3">
          <button onClick={startNewChat} className="btn-primary flex-1 text-xs">
            + New chat
          </button>
        </div>
        <ul className="flex-1 overflow-y-auto p-2">
          {conversations.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => loadConversation(c.id)}
                className={`group relative mb-1 w-full rounded-lg px-3 py-2.5 text-left text-sm transition ${
                  activeId === c.id
                    ? "bg-accent-soft text-accent"
                    : "text-muted hover:bg-surface-2 hover:text-foreground"
                }`}
              >
                <p className="line-clamp-2 pr-6 font-medium leading-snug">{c.title}</p>
                <p className="mt-0.5 text-[10px] opacity-70">
                  {formatDistanceToNow(new Date(c.updatedAt), { addSuffix: true })}
                  {c.repo ? ` · ${c.repo.name}` : ""}
                </p>
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => deleteConv(c.id, e)}
                  onKeyDown={(e) => e.key === "Enter" && deleteConv(c.id, e as unknown as React.MouseEvent)}
                  className="absolute right-2 top-2 hidden rounded p-0.5 text-muted hover:text-red-400 group-hover:block"
                  aria-label="Delete conversation"
                >
                  ×
                </span>
              </button>
            </li>
          ))}
          {conversations.length === 0 && (
            <p className="px-2 py-4 text-center text-xs text-muted">No conversations yet</p>
          )}
        </ul>
      </aside>

      {/* Main chat panel */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border-soft px-4 py-3">
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            className="btn-ghost px-2 py-1 text-xs"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? "◀" : "▶"}
          </button>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold">{title}</h2>
            {repoId && (
              <p className="truncate text-xs text-muted">
                scoped to {repos.find((r) => r.id === repoId)?.name ?? "repo"}
              </p>
            )}
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
          {loadingConv && <div className="skeleton mx-auto h-20 w-full max-w-lg" />}

          {!loadingConv && messages.length === 0 && (
            <div className="mx-auto flex max-w-lg flex-col items-center gap-6 py-12 text-center">
              <div>
                <p className="text-sm font-medium">Ask about your work history</p>
                <p className="mt-1 text-sm text-muted">
                  Conversations maintain full history and context across all turns.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => send(prompt)}
                    disabled={busy}
                    className="btn-ghost text-xs"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} onCopy={() => showToast("Copied to clipboard!", "success")} />
          ))}

          {busy && (
            <div className="card animate-scale-in flex w-fit items-center gap-2 px-4 py-3">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="ml-2 text-xs text-muted">Searching your history…</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-border-soft bg-surface/80 p-3 backdrop-blur-xl">
          <div className="mb-2 flex flex-wrap gap-2">
            {models && models.chat.length > 1 && (
              <select
                value={chatModelId}
                onChange={(e) => onModelChange(e.target.value)}
                className="input w-44 text-xs"
              >
                {models.chat.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}
            <select
              value={repoId}
              onChange={(e) => setRepoId(e.target.value)}
              className="input w-40 text-xs"
            >
              <option value="">All repos</option>
              {repos.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          {agentStage && (
            <div className="mb-2 flex items-center gap-2 text-xs text-accent">
              <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
              <span>{agentStage}</span>
            </div>
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question… (Enter to send, Shift+Enter for newline)"
              rows={1}
              className="input max-h-32 min-h-[44px] flex-1 resize-y py-2.5"
            />
            <button
              onClick={() => send()}
              disabled={busy || !draft.trim()}
              className="btn-primary shrink-0"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  onCopy,
}: {
  message: ChatMessageDto;
  onCopy?: () => void;
}) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      if (onCopy) onCopy();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const formattedTime = message.createdAt
    ? format(new Date(message.createdAt), "h:mm a")
    : "";

  const fullTimestamp = message.createdAt
    ? format(new Date(message.createdAt), "MMM d, yyyy · h:mm:ss a")
    : "";

  return (
    <div
      className={`group animate-fade-up max-w-[88%] ${
        isUser ? "ml-auto" : "mr-auto"
      }`}
    >
      <div
        className={`card p-4 transition-all ${
          isUser ? "border-accent/40 bg-accent-soft" : "bg-surface"
        }`}
      >
        {/* Message Content with Markdown Formatting */}
        <div>
          {isUser ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
          ) : (
            <MarkdownContent content={message.content} />
          )}
        </div>

        {/* Collapsible Sources Dropdown (Default Off) */}
        {message.sources && message.sources.length > 0 && (
          <div className="mt-3 border-t border-border-soft/60 pt-2 text-xs">
            <button
              type="button"
              onClick={() => setSourcesOpen((o) => !o)}
              className="flex items-center gap-1.5 text-muted hover:text-foreground text-[11px] font-medium transition-colors"
            >
              <span>{sourcesOpen ? "▼" : "▶"}</span>
              <span>Sources ({message.sources.length})</span>
            </button>

            {sourcesOpen && (
              <ul className="mt-2 flex flex-col gap-1.5 animate-fade-up">
                {message.sources.slice(0, 8).map((source) => (
                  <li
                    key={`${source.kind}-${source.id}`}
                    className="rounded-md bg-surface-2 px-2.5 py-1.5 text-xs text-muted"
                  >
                    <span className="badge mr-1.5 bg-background text-muted uppercase text-[10px]">
                      {source.kind}
                    </span>
                    {source.date && <span className="mr-1 font-mono text-[11px]">{source.date}</span>}
                    {source.repoName && (
                      <span className="mr-1 text-accent font-mono">{source.repoName}</span>
                    )}
                    <span className="text-foreground/90">{source.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Footer Meta: Model, Timestamp & Copy Button */}
        <div className="mt-2.5 flex items-center justify-between border-t border-border-soft/40 pt-1.5 text-[10px] text-muted">
          <span>{message.model ? `via ${message.model}` : isUser ? "You" : "DevLogger AI"}</span>

          <div className="flex items-center gap-2">
            {formattedTime && (
              <span title={fullTimestamp} className="font-mono cursor-default">
                {formattedTime}
              </span>
            )}

            {/* Copy Button alongside time */}
            <button
              type="button"
              onClick={handleCopy}
              title="Copy message text"
              className="rounded px-1.5 py-0.5 font-mono text-[10px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              {copied ? (
                <span className="text-emerald-400 font-bold">✓ Copied</span>
              ) : (
                <span>📋 Copy</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
