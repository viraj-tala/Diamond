import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateRoughInput,
  CreateRoughResponse,
  RoughDetail,
  RoughListResponse,
} from "@diamond/shared";
import { api } from "@/lib/api-client";

export const roughKeys = {
  all: ["roughs"] as const,
  list: () => [...roughKeys.all, "list"] as const,
  detail: (id: string) => [...roughKeys.all, "detail", id] as const,
};

export function useRoughs() {
  return useQuery({
    queryKey: roughKeys.list(),
    queryFn: () => api.get<RoughListResponse>("/yield/rough"),
  });
}

export function useRough(id: string) {
  return useQuery({
    queryKey: roughKeys.detail(id),
    queryFn: () => api.get<RoughDetail>(`/yield/rough/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateRough() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRoughInput) =>
      api.post<CreateRoughResponse>("/yield/rough", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: roughKeys.all });
    },
  });
}

export function useSelectPlan(roughId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) =>
      api.post<{ ok: true }>(`/yield/rough/${roughId}/select`, { planId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: roughKeys.detail(roughId) });
      void queryClient.invalidateQueries({ queryKey: roughKeys.list() });
    },
  });
}
