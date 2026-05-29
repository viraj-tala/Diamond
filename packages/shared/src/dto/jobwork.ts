import type { JobStatus, JobType } from "../constants";

export interface JobOrderListItem {
  id: string;
  orderCode: string;
  vendorName: string;
  jobType: JobType;
  itemCount: number;
  totalSentCt: number;
  totalReturnCt: number;
  lossCt: number;
  totalPayment: number;
  paid: boolean;
  status: JobStatus;
}

export interface JobOrderListResponse {
  items: JobOrderListItem[];
  totals: {
    activeOrders: number;
    totalLoss: number;
    totalPayments: number;
  };
}

export interface JobOrderItemDto {
  id: string;
  stoneId: string;
  qrCode: string;
  sentWeightCt: number;
  returnWeightCt: number | null;
}

export interface JobOrderDetail {
  id: string;
  orderCode: string;
  vendorName: string;
  jobType: JobType;
  status: JobStatus;
  sentAt: string;
  returnedAt: string | null;
  totalSentCt: number;
  totalReturnCt: number;
  lossCt: number;
  ratePerCt: number;
  totalPayment: number;
  paid: boolean;
  items: JobOrderItemDto[];
}

export interface VendorDto {
  id: string;
  name: string;
  contact: string | null;
  phone: string | null;
  createdAt: string;
  orderCount: number;
}

export interface VendorsResponse {
  items: VendorDto[];
}

export interface JobStoneCandidate {
  id: string;
  qrCode: string;
  currentStage: string;
  currentWeightCt: number;
}

export interface JobCandidatesResponse {
  items: JobStoneCandidate[];
}

export interface CreateJobOrderResponse {
  id: string;
}

export interface CreateVendorResponse {
  id: string;
}
