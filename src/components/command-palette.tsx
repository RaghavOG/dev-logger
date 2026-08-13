"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/components/theme-provider";

interface CommandItem {
  id: string;
  title: string;
  category: "Navigation" | "Quick Action" | "System";
  icon: React.ReactNode;
  shortcut?: string;
  action: () => void;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K or Ctrl+K or '/' when not typing in an input
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName)
      ) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
      setQuery("");
    }
  }, [open]);

  const items: CommandItem[] = [
    // Navigation
    {
      id: "nav-today",
      title: "Today's Daily Log",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 9h18M8 3v4M16 3v4" strokeLinecap="round" />
        </svg>
      ),
      shortcut: "G T",
      action: () => {
        router.push("/today");
        setOpen(false);
      },
    },
    {
      id: "nav-dashboard",
      title: "Dashboard & Analytics",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      ),
      shortcut: "G D",
      action: () => {
        router.push("/dashboard");
        setOpen(false);
      },
    },
    {
      id: "nav-ask",
      title: "Ask AI (RAG Knowledge Recall)",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z" strokeLinejoin="round" />
          <path d="M12 8.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" fill="currentColor" stroke="none" />
        </svg>
      ),
      shortcut: "G A",
      action: () => {
        router.push("/ask");
        setOpen(false);
      },
    },
    {
      id: "nav-work",
      title: "My Work & Tasks",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <rect x="3" y="4" width="7" height="16" rx="1" />
          <rect x="14" y="4" width="7" height="10" rx="1" />
          <rect x="14" y="17" width="7" height="3" rx="0.5" />
        </svg>
      ),
      shortcut: "G W",
      action: () => {
        router.push("/work");
        setOpen(false);
      },
    },
    {
      id: "nav-repos",
      title: "Repositories Hub",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" strokeLinejoin="round" />
        </svg>
      ),
      shortcut: "G R",
      action: () => {
        router.push("/repos");
        setOpen(false);
      },
    },
    {
      id: "nav-graph",
      title: "Knowledge Graph View (Neo4j)",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <circle cx="6" cy="6" r="2.5" />
          <circle cx="18" cy="8" r="2.5" />
          <circle cx="12" cy="18" r="2.5" />
        </svg>
      ),
      shortcut: "G G",
      action: () => {
        router.push("/graph");
        setOpen(false);
      },
    },
    {
      id: "nav-standup",
      title: "Standup Generator & Recaps",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path d="M8 6h8M8 10h8M8 14h5" strokeLinecap="round" />
          <rect x="4" y="4" width="16" height="16" rx="2" />
        </svg>
      ),
      shortcut: "G S",
      action: () => {
        router.push("/standup");
        setOpen(false);
      },
    },
    {
      id: "nav-stats",
      title: "Stats & Engineering Velocity (Heatmap)",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path d="M18 20V10M12 20V4M6 20v-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      shortcut: "G V",
      action: () => {
        router.push("/stats");
        setOpen(false);
      },
    },
    {
      id: "nav-appraisal",
      title: "1-Click Appraisal / Performance Review Packet",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path d="M12 15l-3 4.5 1.5-6L6 9.5l6-.5 2.5-5.5L17 9l6 .5-4.5 4 1.5 6z" strokeLinejoin="round" />
        </svg>
      ),
      shortcut: "G P",
      action: () => {
        router.push("/appraisal");
        setOpen(false);
      },
    },
    {
      id: "nav-search",
      title: "Global Semantic Search",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3-3" strokeLinecap="round" />
        </svg>
      ),
      action: () => {
        router.push("/search");
        setOpen(false);
      },
    },
    {
      id: "nav-mcp",
      title: "MCP Server Integration (Cursor / Claude / VS Code)",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-accent">
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <circle cx="9" cy="9" r="1.5" fill="currentColor" />
          <circle cx="15" cy="9" r="1.5" fill="currentColor" />
          <path d="M8 15h8M9 2v2M15 2v2" strokeLinecap="round" />
        </svg>
      ),
      shortcut: "G M",
      action: () => {
        router.push("/mcp");
        setOpen(false);
      },
    },
    {
      id: "nav-landing",
      title: "Product Landing Page",
      category: "Navigation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      ),
      action: () => {
        router.push("/landing");
        setOpen(false);
      },
    },
    // Quick Actions
    {
      id: "action-sync",
      title: "Sync Repos & Tickets (GitHub / Azure DevOps)",
      category: "Quick Action",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      action: () => {
        router.push("/settings");
        setOpen(false);
      },
    },
    {
      id: "action-export",
      title: "Export All Logs & Notes (JSON / Markdown)",
      category: "Quick Action",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      action: () => {
        router.push("/settings");
        setOpen(false);
      },
    },
    // System
    {
      id: "system-theme",
      title: `Switch to ${theme === "dark" ? "Light" : "Dark"} Theme`,
      category: "System",
      icon: theme === "dark" ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-amber-400">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-accent">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      ),
      action: () => {
        toggleTheme();
        setOpen(false);
      },
    },
    {
      id: "system-settings",
      title: "Settings & AI Models",
      category: "System",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
        </svg>
      ),
      action: () => {
        router.push("/settings");
        setOpen(false);
      },
    },
  ];

  const filteredItems = items.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase()) ||
    item.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
    } else if (e.key === "Enter" && filteredItems[selectedIndex]) {
      e.preventDefault();
      filteredItems[selectedIndex].action();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh] sm:p-6 sm:pt-[15vh]">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={() => setOpen(false)}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-border-soft bg-surface shadow-2xl animate-scale-in">
        {/* Search Header */}
        <div className="flex items-center gap-3 border-b border-border-soft px-4 py-3.5">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 text-muted shrink-0">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3-3" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command or search (e.g. Ask, Repos, Theme)..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted outline-none"
          />
          <kbd className="rounded border border-border-soft bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-[360px] overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted">
              No matching commands or pages found.
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {filteredItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                    selectedIndex === idx
                      ? "bg-accent-soft text-foreground font-medium"
                      : "text-muted hover:bg-surface-2 hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`${selectedIndex === idx ? "text-accent" : "text-muted"}`}>
                      {item.icon}
                    </span>
                    <span>{item.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-border-soft bg-surface-2/60 px-1.5 py-0.5 text-[10px] text-muted">
                      {item.category}
                    </span>
                    {item.shortcut && (
                      <kbd className="font-mono text-[10px] text-muted">
                        {item.shortcut}
                      </kbd>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between border-t border-border-soft bg-surface-2/40 px-4 py-2 text-[11px] text-muted">
          <div className="flex items-center gap-3">
            <span><kbd className="font-mono">↑↓</kbd> navigate</span>
            <span><kbd className="font-mono">↵</kbd> select</span>
          </div>
          <span>DevLogger Command Palette</span>
        </div>
      </div>
    </div>
  );
}

export function CommandPaletteTrigger({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => {
        const event = new KeyboardEvent("keydown", { key: "k", metaKey: true });
        window.dispatchEvent(event);
      }}
      className={`group flex items-center gap-2 rounded-lg border border-border-soft bg-surface-2/60 text-xs text-muted transition-all duration-200 hover:border-accent/40 hover:bg-surface-2 hover:text-foreground ${
        collapsed ? "w-full justify-center p-2" : "w-full justify-between px-2.5 py-1.5"
      }`}
      title="Search or Jump to... (⌘K / Ctrl+K)"
      aria-label="Open Command Palette"
    >
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3-3" strokeLinecap="round" />
        </svg>
        {!collapsed && <span>Search...</span>}
      </div>
      {!collapsed && (
        <kbd className="rounded border border-border-soft bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted">
          ⌘K
        </kbd>
      )}
    </button>
  );
}
