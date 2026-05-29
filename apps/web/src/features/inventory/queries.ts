import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateInventoryItemInput,
  CreateInventoryResponse,
  CreateListingInput,
  InventoryCandidatesResponse,
  InventoryDetail,
  InventoryListResponse,
  InventoryQuery,
  UpdateInventoryStatusInput,
} from "@diamond/shared";
import { api } from "@/lib/api-client";

export const inventoryKeys = {
  all: ["inventory"] as const,
  list: (filters: InventoryQuery) => [...inventoryKeys.all, "list", filters] as const,
  detail: (id: string) => [...inventoryKeys.all, "detail", id] as const,
  candidates: () => [...inventoryKeys.all, "candidates"] as const,
};

function buildQueryString(filters: InventoryQuery): string {
  const params = new URLSearchParams();
  if (filters.shape) params.set("shape", filters.shape);
  if (filters.color) params.set("color", filters.color);
  if (filters.clarity) params.set("clarity", filters.clarity);
  if (filters.status) params.set("status", filters.status);
  if (filters.caratMin !== undefined) params.set("caratMin", String(filters.caratMin));
  if (filters.caratMax !== undefined) params.set("caratMax", String(filters.caratMax));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function useInventory(filters: InventoryQuery) {
  return useQuery({
    queryKey: inventoryKeys.list(filters),
    queryFn: () => api.get<InventoryListResponse>(`/inventory${buildQueryString(filters)}`),
    placeholderData: keepPreviousData,
  });
}

export function useInventoryItem(id: string) {
  return useQuery({
    queryKey: inventoryKeys.detail(id),
    queryFn: () => api.get<InventoryDetail>(`/inventory/${id}`),
    enabled: Boolean(id),
  });
}

export function useInventoryCandidates() {
  return useQuery({
    queryKey: inventoryKeys.candidates(),
    queryFn: () => api.get<InventoryCandidatesResponse>("/inventory/candidates"),
  });
}

export function useCreateInventory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateInventoryItemInput) =>
      api.post<CreateInventoryResponse>("/inventory", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
    },
  });
}

export function useUpdateInventoryStatus(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateInventoryStatusInput) =>
      api.post<{ ok: true }>(`/inventory/${id}/status`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
    },
  });
}

export function useUpsertListing(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateListingInput) =>
      api.post<{ ok: true }>(`/inventory/${id}/listing`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
    },
  });
}

export function useRemoveListing(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.del<{ ok: true }>(`/inventory/${id}/listing`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
    },
  });
}
