import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdvanceStoneInput,
  AdvanceStoneResponse,
  CreateStoneInput,
  CreateStoneResponse,
  ListStonesQuery,
  StoneDetail,
  StoneListResponse,
} from "@diamond/shared";
import { api } from "@/lib/api-client";

export const stoneKeys = {
  all: ["stones"] as const,
  list: (filters: ListStonesQuery) => [...stoneKeys.all, "list", filters] as const,
  detail: (id: string) => [...stoneKeys.all, "detail", id] as const,
};

function buildQueryString(filters: ListStonesQuery): string {
  const params = new URLSearchParams();
  if (filters.stage) params.set("stage", filters.stage);
  if (filters.q) params.set("q", filters.q);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function useStones(filters: ListStonesQuery) {
  return useQuery({
    queryKey: stoneKeys.list(filters),
    queryFn: () => api.get<StoneListResponse>(`/stones${buildQueryString(filters)}`),
    placeholderData: keepPreviousData,
  });
}

export function useStone(id: string) {
  return useQuery({
    queryKey: stoneKeys.detail(id),
    queryFn: () => api.get<StoneDetail>(`/stones/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateStone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateStoneInput) => api.post<CreateStoneResponse>("/stones", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: stoneKeys.all });
    },
  });
}

export function useAdvanceStone(stoneId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AdvanceStoneInput) =>
      api.post<AdvanceStoneResponse>(`/stones/${stoneId}/advance`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: stoneKeys.all });
      void queryClient.invalidateQueries({ queryKey: stoneKeys.detail(stoneId) });
    },
  });
}
