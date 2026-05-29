import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateWorkerInput,
  CreateWorkerResponse,
  IncentiveInput,
  WorkerDetail,
  WorkerListResponse,
  WorkerLogInput,
} from "@diamond/shared";
import { api } from "@/lib/api-client";

export const workerKeys = {
  all: ["workers"] as const,
  list: () => [...workerKeys.all, "list"] as const,
  detail: (id: string) => [...workerKeys.all, "detail", id] as const,
};

export function useWorkers() {
  return useQuery({
    queryKey: workerKeys.list(),
    queryFn: () => api.get<WorkerListResponse>("/workers"),
  });
}

export function useWorker(id: string) {
  return useQuery({
    queryKey: workerKeys.detail(id),
    queryFn: () => api.get<WorkerDetail>(`/workers/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateWorker() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWorkerInput) =>
      api.post<CreateWorkerResponse>("/workers", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: workerKeys.all });
    },
  });
}

export function useAddWorkerLog(workerId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: WorkerLogInput) =>
      api.post<{ ok: true }>(`/workers/${workerId}/log`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: workerKeys.detail(workerId) });
      void queryClient.invalidateQueries({ queryKey: workerKeys.list() });
    },
  });
}

export function useAddIncentive(workerId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: IncentiveInput) =>
      api.post<{ ok: true }>(`/workers/${workerId}/incentive`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: workerKeys.detail(workerId) });
    },
  });
}
