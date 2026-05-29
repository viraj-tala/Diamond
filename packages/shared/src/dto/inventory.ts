import type { InventoryStatus } from "../constants";

export interface InventoryListItem {
  id: string;
  sku: string;
  shape: string;
  caratWeight: number;
  color: string;
  clarity: string;
  certBody: string | null;
  certificateNo: string | null;
  pricePerCt: number;
  totalPrice: number;
  status: InventoryStatus;
  listed: boolean;
}

export interface InventoryListResponse {
  items: InventoryListItem[];
}

export interface InquiryDto {
  id: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string | null;
  message: string | null;
  createdAt: string;
}

export interface ListingDto {
  listPrice: number;
  isPublic: boolean;
  description: string | null;
  inquiries: InquiryDto[];
}

export interface InventoryDetail {
  id: string;
  sku: string;
  shape: string;
  caratWeight: number;
  color: string;
  clarity: string;
  cut: string | null;
  polish: string | null;
  symmetry: string | null;
  fluorescence: string | null;
  certBody: string | null;
  certificateNo: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  pricePerCt: number;
  totalPrice: number;
  status: InventoryStatus;
  location: string | null;
  createdAt: string;
  stoneQrCode: string | null;
  listing: ListingDto | null;
}

export interface InventoryCandidate {
  id: string;
  qrCode: string;
  currentWeightCt: number;
}

export interface InventoryCandidatesResponse {
  items: InventoryCandidate[];
}

export interface CreateInventoryResponse {
  id: string;
}
