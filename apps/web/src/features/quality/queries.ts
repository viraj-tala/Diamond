import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateQualityCheckInput,
  InspectionResult,
  QcCandidatesResponse,
  QualityListResponse,
} from "@diamond/shared";
import { api } from "@/lib/api-client";

export const qualityKeys = {
  all: ["quality"] as const,
  list: () => [...qualityKeys.all, "list"] as const,
  candidates: () => [...qualityKeys.all, "candidates"] as const,
};

export function useQualityChecks() {
  return useQuery({
    queryKey: qualityKeys.list(),
    queryFn: () => api.get<QualityListResponse>("/quality"),
  });
}

export function useQcCandidates() {
  return useQuery({
    queryKey: qualityKeys.candidates(),
    queryFn: () => api.get<QcCandidatesResponse>("/quality/candidates"),
  });
}

export function useCreateInspection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateQualityCheckInput) =>
      api.post<InspectionResult>("/quality", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qualityKeys.all });
      // A REWORK regression changes stone stages.
      void queryClient.invalidateQueries({ queryKey: ["stones"] });
    },
  });
}
