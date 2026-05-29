import type { LiveEvent } from "../events";

export interface DashboardStats {
  rough: number;
  totalStones: number;
  active: number;
  inventory: {
    count: number;
    totalPrice: number;
    caratWeight: number;
  };
  workers: number;
  qc: {
    pass: number;
    rework: number;
    reject: number;
  };
}

export interface RecentInventoryItem {
  id: string;
  sku: string;
  shape: string;
  caratWeight: number;
  color: string;
  clarity: string;
  totalPrice: number;
}

export interface DashboardResponse {
  stats: DashboardStats;
  recentInventory: RecentInventoryItem[];
  recentEvents: LiveEvent[];
}
