import type { Stage } from "../constants";

export interface ScanResponse {
  ok: true;
  idempotent?: boolean;
  stoneId?: string;
  qrCode?: string;
  from: Stage;
  to: Stage;
  weightAfter?: number;
  lossCt?: number;
}
