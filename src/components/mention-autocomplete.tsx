"use client";

import React, { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api-client";
import type { RepoDto, WorkItemDto } from "@/types/api";

export interface AutocompleteItem {
  id: string;
  type: "repo" | "tag" | "workItem" | "wikilink";
  label: string;
  subLabel?: string;
  value: string;
  data?: any;
}

interface MentionAutocompleteProps {
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  text: string;
  onTextChange: (newText: string) => void;
  onSelectRepo?: (repoId: string) => void;
  onSelectWorkItem?: (workItemId: string) => void;
  onAddTag?: (tag: string) => void;
}

export function MentionAutocomplete({
  textareaRef,
  text,
  onTextChange,
  onSelectRepo,
  onSelectWorkItem,
  onAddTag,
}: MentionAutocompleteProps) {
  const [active, setActive] = useState(false);
  const [trigger, setTrigger] = useState<"@" | "#" | "[[" | null>(null);
  const [query, setQuery] = useState("");
  const [cursorIdx, setCursorIdx] = useState(0);
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;

    const checkTrigger = () => {
      const pos = el.selectionStart;
      setCursorIdx(pos);
      const textBefore = el.value.slice(0, pos);

      // Check [[ wikilink
      const wikiMatch = textBefore.match(/\[\[([^\]]*)$/);
      if (wikiMatch) {
        setTrigger("[[");
        setQuery(wikiMatch[1]);
        setActive(true);
        return;
      }

      // Check @ repo
      const atMatch = textBefore.match(/(?:^|\s)@([a-zA-Z0-9_-]*)$/);
      if (atMatch) {
        setTrigger("@");
        setQuery(atMatch[1]);
        setActive(true);
        return;
      }

      // Check # tag or story ID
      const hashMatch = textBefore.match(/(?:^|\s)#([a-zA-Z0-9_-]*)$/);
      if (hashMatch) {
        setTrigger("#");
        setQuery(hashMatch[1]);
        setActive(true);
        return;
      }

      setActive(false);
      setTrigger(null);
    };

    el.addEventListener("keyup", checkTrigger);
    el.addEventListener("click", checkTrigger);
    return () => {
      el.removeEventListener("keyup", checkTrigger);
      el.removeEventListener("click", checkTrigger);
    };
  }, [textareaRef, text]);

  useEffect(() => {
    if (!active || !trigger) return;

    let isMounted = true;
    setLoading(true);

    const fetchMatches = async () => {
      try {
        let typeParam = "all";
        if (trigger === "@") typeParam = "repo";
        if (trigger === "#") typeParam = "all"; // get tags AND work items/stories!
        if (trigger === "[[") typeParam = "wikilink";

        const res = await api<{
          repos?: Array<{ id: string; name: string }>;
          tags?: string[];
          workItems?: Array<{
            id: string;
            externalRef: string | null;
            title: string;
            type: string;
            status: string;
            repoId: string | null;
          }>;
          notes?: Array<{ id: string; title: string }>;
        }>(`/api/autocomplete?type=${typeParam}&q=${encodeURIComponent(query)}`);

        if (!isMounted) return;

        const items: AutocompleteItem[] = [];

        if (trigger === "@" && res.repos) {
          for (const r of res.repos) {
            items.push({
              id: r.id,
              type: "repo",
              label: `@${r.name}`,
              subLabel: "Repository",
              value: `@${r.name} `,
              data: r,
            });
          }
        }

        if (trigger === "#") {
          // Azure DevOps / GitHub Tickets first
          if (res.workItems) {
            for (const w of res.workItems) {
              const ref = w.externalRef ? `#${w.externalRef}` : "";
              items.push({
                id: w.id,
                type: "workItem",
                label: `${ref} ${w.title}`,
                subLabel: `${w.type} · ${w.status}`,
                value: `${ref ? ref + " " : ""}${w.title} `,
                data: w,
              });
            }
          }
          // Tags second
          if (res.tags) {
            for (const t of res.tags) {
              items.push({
                id: `tag-${t}`,
                type: "tag",
                label: `#${t}`,
                subLabel: "Tag",
                value: `#${t} `,
                data: t,
              });
            }
          }
        }

        if (trigger === "[[" && res.notes) {
          for (const n of res.notes) {
            items.push({
              id: n.id,
              type: "wikilink",
              label: `[[${n.title}]]`,
              subLabel: "Note / Document",
              value: `[[${n.title}]] `,
              data: n,
            });
          }
        }

        setSuggestions(items);
        setSelectedIndex(0);
      } catch {
        // Ignore autocomplete fetch errors
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    const timer = setTimeout(fetchMatches, 80);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [active, trigger, query]);

  const insertSuggestion = (item: AutocompleteItem) => {
    const el = textareaRef.current;
    if (!el) return;

    const pos = cursorIdx;
    const textBefore = el.value.slice(0, pos);
    const textAfter = el.value.slice(pos);

    let prefixLength = 0;
    if (trigger === "[[") {
      const match = textBefore.match(/\[\[([^\]]*)$/);
      prefixLength = match ? match[0].length : 0;
    } else if (trigger === "@" || trigger === "#") {
      const match = textBefore.match(/(?:^|\s)([@#][a-zA-Z0-9_-]*)$/);
      prefixLength = match ? match[1].length : 0;
    }

    const newBefore = textBefore.slice(0, textBefore.length - prefixLength);
    const newText = newBefore + item.value + textAfter;
    onTextChange(newText);

    if (item.type === "repo" && onSelectRepo && item.data?.id) {
      onSelectRepo(item.data.id);
    }
    if (item.type === "workItem" && onSelectWorkItem && item.data?.id) {
      onSelectWorkItem(item.data.id);
    }
    if (item.type === "tag" && onAddTag && item.data) {
      onAddTag(item.data);
    }

    setActive(false);
    setTrigger(null);

    setTimeout(() => {
      el.focus();
      const nextCursor = newBefore.length + item.value.length;
      el.setSelectionRange(nextCursor, nextCursor);
    }, 10);
  };

  const insertSuggestionRef = useRef(insertSuggestion);
  insertSuggestionRef.current = insertSuggestion;

  useEffect(() => {
    if (!active || suggestions.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % suggestions.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
      } else if (e.key === "Tab" || (e.key === "Enter" && !e.metaKey && !e.ctrlKey)) {
        if (suggestions[selectedIndex]) {
          e.preventDefault();
          insertSuggestionRef.current(suggestions[selectedIndex]);
        }
      } else if (e.key === "Escape") {
        setActive(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [active, suggestions, selectedIndex]);

  if (!active || (suggestions.length === 0 && !loading)) return null;

  return (
    <div className="absolute left-4 bottom-14 z-30 w-80 max-h-56 overflow-y-auto rounded-xl border border-border-soft bg-surface shadow-2xl animate-scale-in p-1">
      <div className="flex items-center justify-between border-b border-border-soft px-2.5 py-1.5 text-[11px] text-muted">
        <span className="font-semibold">
          {trigger === "@" && "Select Repository"}
          {trigger === "#" && "Link Azure DevOps Story or Tag"}
          {trigger === "[[" && "Link Note / Wikilink"}
        </span>
        <kbd className="font-mono text-[10px]">Tab / ↵ to insert</kbd>
      </div>

      {loading && suggestions.length === 0 ? (
        <div className="p-3 text-center text-xs text-muted">Searching Azure DevOps &amp; Repos…</div>
      ) : (
        <div className="flex flex-col gap-0.5 mt-1">
          {suggestions.map((item, idx) => (
            <button
              key={item.id + idx}
              type="button"
              onClick={() => insertSuggestion(item)}
              onMouseEnter={() => setSelectedIndex(idx)}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                selectedIndex === idx
                  ? "bg-accent-soft text-foreground font-medium"
                  : "text-muted hover:bg-surface-2 hover:text-foreground"
              }`}
            >
              <div className="min-w-0 flex-1 pr-2">
                <p className="truncate text-xs font-medium text-foreground">{item.label}</p>
                {item.subLabel && <p className="truncate text-[10px] text-muted">{item.subLabel}</p>}
              </div>
              <span className="shrink-0 rounded border border-border-soft bg-surface-2 px-1 py-0.5 font-mono text-[9px] text-muted">
                {item.type}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
