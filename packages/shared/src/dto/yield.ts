export interface PolishedOutputDto {
  id: string;
  weightCt: number;
  shape: string;
  color: string;
  clarity: string;
  estPricePerCt: number;
}

export interface CutPlanDto {
  id: string;
  name: string;
  strategy: string;
  expectedYieldPct: number;
  estRevenue: number;
  estCost: number;
  estProfit: number;
  notes: string | null;
  isSelected: boolean;
  createdByName: string | null;
  outputs: PolishedOutputDto[];
}

export interface RoughListItem {
  id: string;
  code: string;
  weightCt: number;
  color: string | null;
  clarity: string | null;
  shape: string | null;
  costPerCt: number;
  createdAt: string;
  bestPlanName: string | null;
  bestPlanProfit: number | null;
}

export interface RoughListResponse {
  items: RoughListItem[];
}

export interface RoughDetail {
  id: string;
  code: string;
  weightCt: number;
  color: string | null;
  clarity: string | null;
  shape: string | null;
  costPerCt: number;
  notes: string | null;
  createdAt: string;
  plans: CutPlanDto[];
}

export interface CreateRoughResponse {
  id: string;
}
