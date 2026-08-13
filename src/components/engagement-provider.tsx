"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "@/lib/api-client";
import type { EngagementStatsDto } from "@/types/api";

interface EngagementContextValue {
  engagement: EngagementStatsDto | null;
  loading: boolean;
  refreshEngagement: () => Promise<EngagementStatsDto | null>;
}

const EngagementContext = createContext<EngagementContextValue | null>(null);

export function EngagementProvider({ children }: { children: React.ReactNode }) {
  const [engagement, setEngagement] = useState<EngagementStatsDto | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshEngagement = useCallback(async () => {
    try {
      const data = await api<EngagementStatsDto>("/api/engagement");
      setEngagement(data);
      return data;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshEngagement();
  }, [refreshEngagement]);

  return (
    <EngagementContext.Provider
      value={{ engagement, loading, refreshEngagement }}
    >
      {children}
    </EngagementContext.Provider>
  );
}

export function useEngagement() {
  const ctx = useContext(EngagementContext);
  if (!ctx) {
    throw new Error("useEngagement must be used within EngagementProvider");
  }
  return ctx;
}
