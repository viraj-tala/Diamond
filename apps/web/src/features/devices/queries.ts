import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateDeviceInput,
  CreateDeviceResponse,
  DeviceListResponse,
} from "@diamond/shared";
import { api } from "@/lib/api-client";

export const deviceKeys = {
  all: ["devices"] as const,
  list: () => [...deviceKeys.all, "list"] as const,
};

export function useDevices() {
  return useQuery({
    queryKey: deviceKeys.list(),
    queryFn: () => api.get<DeviceListResponse>("/devices"),
    retry: false,
  });
}

export function useCreateDevice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDeviceInput) =>
      api.post<CreateDeviceResponse>("/devices", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: deviceKeys.all });
    },
  });
}

export function useRevokeDevice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<{ ok: true }>(`/devices/${id}/revoke`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: deviceKeys.all });
    },
  });
}
