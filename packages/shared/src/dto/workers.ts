export interface WorkerListItem {
  id: string;
  name: string;
  email: string;
  employeeCode: string;
  department: string;
  totalPieces: number;
  avgRecovery: number;
  totalErrors: number;
  totalHours: number;
  efficiency: number;
}

export interface WorkerListResponse {
  items: WorkerListItem[];
}

export interface WorkerDailyLogDto {
  id: string;
  date: string;
  piecesCompleted: number;
  recoveryPct: number;
  errors: number;
  machineHours: number;
}

export interface IncentiveDto {
  id: string;
  monthYear: string;
  amount: number;
  basis: string;
  paid: boolean;
}

export interface WorkerDetail {
  id: string;
  name: string;
  email: string;
  employeeCode: string;
  department: string;
  joinDate: string;
  hourlyRate: number;
  totalPieces: number;
  avgRecovery: number;
  totalIncentive: number;
  dailyLogs: WorkerDailyLogDto[];
  incentives: IncentiveDto[];
}

export interface CreateWorkerResponse {
  id: string;
}
