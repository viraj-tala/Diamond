import type { Stage } from "../constants";

export interface StoneListItem {
  id: string;
  qrCode: string;
  rfidTag: string | null;
  currentStage: Stage;
  startWeightCt: number;
  currentWeightCt: number;
  reworkCount: number;
  notes: string | null;
  /** ISO-8601 timestamp. */
  updatedAt: string;
  roughCode: string | null;
}

export interface StoneListResponse {
  items: StoneListItem[];
  /** Map of stage -> number of stones currently in that stage. */
  counts: Record<Stage, number>;
}

export interface StageEventDto {
  id: string;
  stage: Stage;
  startedAt: string;
  completedAt: string | null;
  weightBefore: number;
  weightAfter: number | null;
  lossCt: number | null;
  workerId: string | null;
  notes: string | null;
}

export interface StoneDetail extends StoneListItem {
  createdAt: string;
  events: StageEventDto[];
}

export interface CreateStoneResponse {
  id: string;
}

export interface AdvanceStoneResponse {
  ok: true;
  stoneId: string;
  from: Stage;
  to: Stage;
  weightAfter: number;
  lossCt: number;
}
