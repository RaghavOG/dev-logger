"use client";

import { createContext, useCallback, useContext, useState } from "react";

interface Toast {
  id: number;
  message: string;
  variant?: "success" | "error" | "info" | "default";
}

interface ToastContextValue {
  showToast: (message: string, variant?: "success" | "error" | "info" | "default") => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (message: string, variant: "success" | "error" | "info" | "default" = "default") => {
      const id = Date.now();
      setToasts((prev) => [...prev, { id, message, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3500);
    },
    []
  );

  const removeToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full sm:w-auto">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-xl transition-all duration-200 animate-fade-up ${
              t.variant === "success"
                ? "border-emerald-500/40 bg-emerald-950/90 text-emerald-200 shadow-emerald-950/40"
                : t.variant === "error"
                ? "border-red-500/40 bg-red-950/90 text-red-200 shadow-red-950/40"
                : t.variant === "info"
                ? "border-sky-500/40 bg-sky-950/90 text-sky-200 shadow-sky-950/40"
                : "border-border-soft bg-surface/95 text-foreground shadow-black/30"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {t.variant === "success" && (
                <div className="h-4 w-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="h-2.5 w-2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
              )}
              {t.variant === "error" && (
                <div className="h-4 w-4 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-2.5 w-2.5">
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </div>
              )}
              {t.variant === "info" && (
                <div className="h-4 w-4 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-2.5 w-2.5">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                </div>
              )}
              {t.variant === "default" && (
                <div className="h-4 w-4 rounded-full bg-accent/20 text-accent flex items-center justify-center shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                </div>
              )}
              <span className="leading-snug">{t.message}</span>
            </div>

            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="rounded p-1 text-muted hover:text-foreground transition-colors shrink-0"
              aria-label="Dismiss toast"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
