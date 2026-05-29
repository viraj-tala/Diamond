import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateJobOrderInput,
  CreateJobOrderResponse,
  CreateVendorInput,
  CreateVendorResponse,
  JobCandidatesResponse,
  JobOrderDetail,
  JobOrderListResponse,
  MarkPaidInput,
  ReturnOrderInput,
  VendorsResponse,
} from "@diamond/shared";
import { api } from "@/lib/api-client";

export const jobworkKeys = {
  all: ["jobwork"] as const,
  list: () => [...jobworkKeys.all, "list"] as const,
  detail: (id: string) => [...jobworkKeys.all, "detail", id] as const,
  vendors: () => [...jobworkKeys.all, "vendors"] as const,
  candidates: () => [...jobworkKeys.all, "candidates"] as const,
};

export function useJobOrders() {
  return useQuery({
    queryKey: jobworkKeys.list(),
    queryFn: () => api.get<JobOrderListResponse>("/jobwork"),
  });
}

export function useJobOrder(id: string) {
  return useQuery({
    queryKey: jobworkKeys.detail(id),
    queryFn: () => api.get<JobOrderDetail>(`/jobwork/${id}`),
    enabled: Boolean(id),
  });
}

export function useVendors() {
  return useQuery({
    queryKey: jobworkKeys.vendors(),
    queryFn: () => api.get<VendorsResponse>("/jobwork/vendors"),
  });
}

export function useJobCandidates() {
  return useQuery({
    queryKey: jobworkKeys.candidates(),
    queryFn: () => api.get<JobCandidatesResponse>("/jobwork/candidates"),
  });
}

export function useCreateJobOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateJobOrderInput) =>
      api.post<CreateJobOrderResponse>("/jobwork", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobworkKeys.all });
    },
  });
}

export function useCreateVendor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateVendorInput) =>
      api.post<CreateVendorResponse>("/jobwork/vendors", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobworkKeys.vendors() });
    },
  });
}

export function useReturnOrder(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReturnOrderInput) =>
      api.post<{ ok: true }>(`/jobwork/${id}/return`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobworkKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: jobworkKeys.list() });
    },
  });
}

export function useSetOrderPaid(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: MarkPaidInput) => api.post<{ ok: true }>(`/jobwork/${id}/pay`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobworkKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: jobworkKeys.list() });
    },
  });
}
