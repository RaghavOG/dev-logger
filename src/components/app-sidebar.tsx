"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { NavLinks } from "@/components/nav-links";
import { NavEngagement } from "@/components/nav-engagement";
import { ThemeToggle } from "@/components/theme-provider";
import { CommandPaletteTrigger } from "@/components/command-palette";

interface AppSidebarProps {
  user: {
    name?: string | null;
    email?: string | null;
    role?: "USER" | "ADMIN" | "SUPER_ADMIN";
  };
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}

export function AppSidebar({ user, signOutAction, children }: AppSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("devlogger-sidebar-collapsed");
    if (saved !== null) {
      setCollapsed(saved === "true");
    }
    setMounted(true);

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setCollapsed((prev) => {
          const next = !prev;
          localStorage.setItem("devlogger-sidebar-collapsed", String(next));
          return next;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("devlogger-sidebar-collapsed", String(next));
  };

  const initials = (user.name || user.email || "DL")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";

  return (
    <div className="flex min-h-screen">
      {/* Mobile Top Bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-border-soft bg-surface/90 px-4 backdrop-blur-lg md:hidden">
        <div className="flex items-center gap-2">
          <div className="glow flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent-2 text-xs font-bold text-white">
            DL
          </div>
          <span className="font-semibold tracking-tight">
            Dev<span className="text-gradient">Logger</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle collapsed />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-soft bg-surface-2 text-muted hover:text-foreground"
            aria-label="Toggle Mobile Menu"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              {mobileOpen ? (
                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar (Desktop & Mobile Drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-border-soft bg-surface/80 p-3 backdrop-blur-xl transition-all duration-300 ease-in-out ${
          collapsed ? "w-[68px]" : "w-64"
        } ${
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Collapse Toggle Button */}
        <button
          type="button"
          onClick={toggleCollapse}
          className="absolute -right-3 top-6 z-50 hidden h-6 w-6 items-center justify-center rounded-full border border-border-soft bg-surface shadow-md hover:bg-surface-2 hover:text-foreground md:flex transition-colors"
          title={collapsed ? "Expand sidebar (⌘B)" : "Collapse sidebar (⌘B)"}
          aria-label="Toggle sidebar"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className={`h-3 w-3 transition-transform duration-300 ${
              collapsed ? "rotate-180" : ""
            }`}
          >
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Header / Brand */}
        <div className="mb-4 flex items-center px-1 min-h-[36px]">
          <Link
            href="/"
            className="flex items-center gap-2.5 group w-full"
            title="DevLogger Home"
          >
            <div className="glow flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent-2 text-sm font-bold text-white group-hover:scale-105 transition-transform">
              DL
            </div>
            {!collapsed && (
              <span className="font-semibold tracking-tight truncate animate-fade-in">
                Dev<span className="text-gradient">Logger</span>
              </span>
            )}
          </Link>
        </div>

        {/* Command Palette Trigger */}
        <div className="mb-2 px-1">
          <CommandPaletteTrigger collapsed={collapsed} />
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto py-1">
          <NavLinks collapsed={collapsed} userRole={user.role} />
        </div>

        {/* Engagement & Streaks */}
        <NavEngagement collapsed={collapsed} />

        {/* Footer: Theme Toggle + User Details */}
        <div className="mt-auto flex flex-col gap-2.5 border-t border-border-soft pt-3">
          {/* Theme Switcher */}
          <ThemeToggle collapsed={collapsed} />

          {/* User Profile Card */}
          {!collapsed ? (
            <div className="rounded-xl border border-border-soft bg-surface-2/40 p-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-xs font-medium">{user.name || "Developer"}</p>
                    {isAdmin && (
                      <span className="text-[9px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-1 rounded">
                        {user.role === "SUPER_ADMIN" ? "SUPER" : "ADMIN"}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-muted">{user.email}</p>
                </div>
              </div>
              <form action={signOutAction} className="mt-2">
                <button
                  type="submit"
                  className="btn-ghost w-full py-1 text-xs text-red-400 hover:border-red-400/50 hover:bg-red-500/10 hover:text-red-300"
                >
                  Sign Out
                </button>
              </form>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent"
                title={`${user.name || "Developer"} (${user.email})`}
              >
                {initials}
              </div>
              <form action={signOutAction} className="w-full">
                <button
                  type="submit"
                  title="Sign out"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft text-muted hover:border-red-400/50 hover:bg-red-500/10 hover:text-red-300"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </form>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main
        className={`flex-1 transition-all duration-300 ease-in-out ${
          collapsed ? "md:ml-[68px]" : "md:ml-64"
        } min-h-screen overflow-x-hidden`}
      >
        <div className="mx-auto max-w-7xl px-4 py-8 pt-20 md:px-8 md:pt-8">
          {children}
        </div>
      </main>
    </div>
  );
}
