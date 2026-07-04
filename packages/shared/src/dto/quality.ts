import type { QcResult } from "../constants";

export interface QcCheckDto {
  id: string;
  stoneQrCode: string;
  inspectorName: string;
  defects: string[];
  defectCount: number;
  overallScore: number;
  recommendation: QcResult;
  createdAt: string;
}

export interface QualityListResponse {
  items: QcCheckDto[];
  counts: Record<QcResult, number>;
}

export interface QcStoneCandidate {
  id: string;
  qrCode: string;
  currentStage: string;
  currentWeightCt: number;
}

export interface QcCandidatesResponse {
  items: QcStoneCandidate[];
}

export interface InspectionResult {
  id: string;
  defects: string[];
  defectCount: number;
  overallScore: number;
  recommendation: QcResult;
  regressedFrom: string | null;
  reworkCount: number;
  /** Human-readable one-liner explaining the verdict. */
  reasoning: string;
  /** Which backend produced the analysis. */
  source: "claude" | "gemini" | "stub";
}
