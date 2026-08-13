"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { EngagementProvider } from "@/components/engagement-provider";
import { ToastProvider } from "@/components/toast-provider";
import { CommandPalette } from "@/components/command-palette";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <EngagementProvider>
          <CommandPalette />
          {children}
        </EngagementProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
