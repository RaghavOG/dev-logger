"use client";

import { EngagementProvider } from "@/components/engagement-provider";
import { ToastProvider } from "@/components/toast-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <EngagementProvider>{children}</EngagementProvider>
    </ToastProvider>
  );
}
