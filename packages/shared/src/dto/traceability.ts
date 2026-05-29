export interface TraceListItem {
  id: string;
  stoneId: string;
  qrCode: string;
  eventType: string;
  actor: string;
  hash: string;
  recordedAt: string;
}

export interface TraceListResponse {
  items: TraceListItem[];
  stoneCount: number;
  eventCount: number;
}

export interface TraceChainEvent {
  id: string;
  eventType: string;
  actor: string;
  location: string | null;
  recordedAt: string;
  prevHash: string | null;
  hash: string;
  metadata: string | null;
  valid: boolean;
}

export interface TraceChainResponse {
  stoneId: string;
  qrCode: string;
  roughCode: string | null;
  allValid: boolean;
  events: TraceChainEvent[];
}
