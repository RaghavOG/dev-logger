"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEngagement } from "@/components/engagement-provider";

const ICONS: Record<string, React.ReactNode> = {
  "/dashboard": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  "/today": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" strokeLinecap="round" />
    </svg>
  ),
  "/work": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <rect x="3" y="4" width="7" height="16" rx="1" />
      <rect x="14" y="4" width="7" height="10" rx="1" />
      <rect x="14" y="17" width="7" height="3" rx="0.5" />
    </svg>
  ),
  "/standup": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <path d="M8 6h8M8 10h8M8 14h5" strokeLinecap="round" />
      <rect x="4" y="4" width="16" height="16" rx="2" />
    </svg>
  ),
  "/repos": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" strokeLinejoin="round" />
    </svg>
  ),
  "/search": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3-3" strokeLinecap="round" />
    </svg>
  ),
  "/ask": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z" strokeLinejoin="round" />
      <path d="M12 8.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" fill="currentColor" stroke="none" />
    </svg>
  ),
  "/refine": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <path d="M12 3l2.5 5.5L20 11l-5.5 2.5L12 19l-2.5-5.5L4 11l5.5-2.5L12 3z" strokeLinejoin="round" />
    </svg>
  ),
  "/graph": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="18" cy="8" r="2.5" />
      <circle cx="12" cy="18" r="2.5" />
      <path d="M8.2 7.2l7.3 0.5M7.2 8.2l3.6 7.6M16.8 10.2l-3.4 5.8" strokeLinecap="round" />
    </svg>
  ),
  "/stats": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <path d="M18 20V10M12 20V4M6 20v-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  "/appraisal": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <path d="M12 15l-3 4.5 1.5-6L6 9.5l6-.5 2.5-5.5L17 9l6 .5-4.5 4 1.5 6z" strokeLinejoin="round" />
    </svg>
  ),
  "/mcp": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0 text-accent">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="9" cy="9" r="1.5" fill="currentColor" />
      <circle cx="15" cy="9" r="1.5" fill="currentColor" />
      <path d="M8 15h8M9 2v2M15 2v2" strokeLinecap="round" />
    </svg>
  ),
  "/admin": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0 text-amber-400">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinejoin="round" />
    </svg>
  ),
  "/settings": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
    </svg>
  ),
};

const BASE_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/today", label: "Today" },
  { href: "/work", label: "My Work" },
  { href: "/standup", label: "Standup" },
  { href: "/repos", label: "Repos" },
  { href: "/stats", label: "Stats & Velocity" },
  { href: "/appraisal", label: "Appraisal Packet" },
  { href: "/search", label: "Search" },
  { href: "/ask", label: "Ask" },
  { href: "/refine", label: "Refine AI", badge: "New" },
  { href: "/graph", label: "Graph" },
  { href: "/mcp", label: "MCP Server", badge: "AI" },
  { href: "/settings", label: "Settings" },
];

export function NavLinks({
  collapsed = false,
  userRole = "USER",
}: {
  collapsed?: boolean;
  userRole?: "USER" | "ADMIN" | "SUPER_ADMIN";
}) {
  const pathname = usePathname();
  const { engagement } = useEngagement();
  const needsLogToday = engagement && !engagement.streak.loggedToday;

  const isAdmin = userRole === "ADMIN" || userRole === "SUPER_ADMIN";

  const links = isAdmin
    ? [
        ...BASE_LINKS.slice(0, 11),
        { href: "/admin", label: "Admin & Cost", badge: "🛡️" },
        ...BASE_LINKS.slice(11),
      ]
    : BASE_LINKS;

  return (
    <nav className="flex flex-col gap-1">
      {links.map((link) => {
        const { href, label, badge } = link as any;
        const active = pathname.startsWith(href);
        const showNudge = href === "/today" && needsLogToday;
        return (
          <Link
            key={href}
            href={href}
            title={collapsed ? label : undefined}
            className={`group relative flex items-center rounded-lg text-sm transition-all duration-200 ${
              collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2"
            } ${
              active
                ? "bg-accent-soft font-medium text-accent"
                : "text-muted hover:bg-surface-2 hover:text-foreground"
            }`}
          >
            <span
              className={`absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-accent transition-all duration-300 ${
                active ? "opacity-100" : "opacity-0"
              }`}
            />
            <span
              className={`transition-colors duration-200 ${
                active ? "text-accent" : "text-muted group-hover:text-foreground"
              }`}
            >
              {ICONS[href]}
            </span>
            {!collapsed && (
              <span className="flex flex-1 items-center justify-between truncate">
                <span className="truncate">{label}</span>
                {badge && (
                  <span className="rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-semibold text-accent uppercase tracking-wider">
                    {badge}
                  </span>
                )}
                {showNudge && !badge && (
                  <span
                    className="h-2 w-2 rounded-full bg-amber-400 animate-pulse"
                    title="Log today's work to keep your streak"
                  />
                )}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
