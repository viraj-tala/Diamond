import { useQuery } from "@tanstack/react-query";
import type { TraceChainResponse, TraceListResponse } from "@diamond/shared";
import { api } from "@/lib/api-client";

export const traceKeys = {
  all: ["traceability"] as const,
  list: () => [...traceKeys.all, "list"] as const,
  chain: (stoneId: string) => [...traceKeys.all, "chain", stoneId] as const,
};

export function useTraceList() {
  return useQuery({
    queryKey: traceKeys.list(),
    queryFn: () => api.get<TraceListResponse>("/traceability"),
  });
}

export function useTraceChain(stoneId: string) {
  return useQuery({
    queryKey: traceKeys.chain(stoneId),
    queryFn: () => api.get<TraceChainResponse>(`/traceability/${stoneId}`),
    enabled: Boolean(stoneId),
  });
}
