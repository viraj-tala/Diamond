import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreatePricePointInput,
  PricePointsResponse,
  PricingQuery,
} from "@diamond/shared";
import { api } from "@/lib/api-client";

export const pricingKeys = {
  all: ["pricePoints"] as const,
  query: (filters: PricingQuery) => [...pricingKeys.all, filters] as const,
};

function buildQueryString(filters: PricingQuery): string {
  const params = new URLSearchParams();
  params.set("shape", filters.shape);
  params.set("color", filters.color);
  params.set("clarity", filters.clarity);
  params.set("carat", String(filters.carat));
  return params.toString();
}

export function usePricePoints(filters: PricingQuery) {
  return useQuery({
    queryKey: pricingKeys.query(filters),
    queryFn: () => api.get<PricePointsResponse>(`/pricing?${buildQueryString(filters)}`),
    placeholderData: keepPreviousData,
  });
}

export function useAddPricePoint() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePricePointInput) => api.post<{ ok: true }>("/pricing", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: pricingKeys.all });
    },
  });
}
