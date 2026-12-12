"use client";

import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api-client";
import { copyToClipboard } from "@/lib/clipboard";
import type { ApiKeyDto } from "@/server/services/api-key.service";

export function ApiKeysManager() {
  const [keys, setKeys] = useState<ApiKeyDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchKeys = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api<ApiKeyDto[]>("/api/keys");
      setKeys(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load keys");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (showModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showModal]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      const res = await api<{ id: string; name: string; key: string }>("/api/keys", {
        method: "POST",
        body: { name: keyName || "API Key" },
      });
      setNewlyCreatedKey(res.key);
      setKeyName("");
      setShowModal(false);
      await fetchKeys();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate key");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Are you sure you want to revoke this API key? Any agents using it will immediately lose access.")) {
      return;
    }
    try {
      await api(`/api/keys/${id}`, { method: "DELETE" });
      await fetchKeys();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to revoke key");
    }
  };

  const copyKey = async (text: string) => {
    const ok = await copyToClipboard(text);
    if (!ok) {
      setError("Failed to copy API key to clipboard");
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="card p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-soft pb-4">
        <div>
          <h2 className="text-base font-bold tracking-tight">Personal API Keys</h2>
          <p className="text-xs text-muted">
            Authenticate your MCP server, Cursor IDE, Claude Desktop, or CI/CD pipelines.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="btn-primary py-1.5 px-3 text-xs flex items-center gap-1.5"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
          <span>Generate API Key</span>
        </button>
      </div>

      {/* New Key Alert Banner */}
      {newlyCreatedKey && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2 animate-fade-up">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>New API Key Generated Successfully!</span>
          </div>
          <p className="text-xs text-muted">
            Make sure to copy your key now. You won&apos;t be able to see it again!
          </p>
          <div className="flex items-center gap-2 pt-1">
            <code className="flex-1 rounded-lg border border-border-soft bg-surface p-2.5 font-mono text-xs text-foreground select-all break-all">
              {newlyCreatedKey}
            </code>
            <button
              type="button"
              onClick={() => copyKey(newlyCreatedKey)}
              className="btn-secondary py-2 px-3 text-xs shrink-0 font-medium"
            >
              {copied ? "Copied! ✓" : "Copy Key"}
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}

      {/* List Active Keys */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-muted uppercase tracking-wider">Active Keys</h3>
        {loading ? (
          <div className="skeleton h-16 w-full" />
        ) : keys.length === 0 ? (
          <p className="text-xs text-muted py-2">No API keys created yet. Generate one to connect remote AI agents.</p>
        ) : (
          <div className="divide-y divide-border-soft border border-border-soft rounded-xl overflow-hidden bg-surface-2/40">
            {keys.map((k) => (
              <div key={k.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-foreground">{k.name}</span>
                    <span className="font-mono text-[11px] text-muted rounded bg-surface px-1.5 py-0.5 border border-border-soft">
                      {k.keyPrefix}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted">
                    Created {new Date(k.createdAt).toLocaleDateString()} · {k.lastUsedAt ? `Last used ${new Date(k.lastUsedAt).toLocaleDateString()}` : "Never used"}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRevoke(k.id)}
                  className="btn-ghost py-1 px-2.5 text-xs text-red-400 hover:border-red-400 hover:bg-red-400/10 shrink-0 self-start sm:self-center"
                >
                  Revoke Key
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-up">
          <div className="card max-w-md w-full p-6 space-y-4 shadow-2xl border-accent/30">
            <h3 className="text-base font-bold tracking-tight">Generate New API Key</h3>
            <p className="text-xs text-muted">
              Choose a descriptive name to identify where this key is used (e.g. &quot;Cursor Work Laptop&quot; or &quot;Claude Desktop&quot;).
            </p>

            <form onSubmit={handleCreate} className="space-y-4">
              <input
                type="text"
                placeholder="Key name (e.g. Cursor Work Laptop)"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                className="input w-full text-xs"
                required
                autoFocus
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-ghost py-1.5 px-3 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-primary py-1.5 px-3 text-xs"
                >
                  {creating ? "Generating..." : "Create Key"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
