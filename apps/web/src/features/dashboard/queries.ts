import { useQuery } from "@tanstack/react-query";
import type { DashboardResponse } from "@diamond/shared";
import { api } from "@/lib/api-client";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  stats: () => [...dashboardKeys.all, "stats"] as const,
};

export function useDashboard() {
  return useQuery({
    queryKey: dashboardKeys.stats(),
    queryFn: () => api.get<DashboardResponse>("/dashboard/stats"),
  });
}
