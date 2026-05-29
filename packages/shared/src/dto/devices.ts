export interface DeviceDto {
  id: string;
  name: string;
  location: string | null;
  active: boolean;
  lastSeenAt: string | null;
  createdAt: string;
}

export interface DeviceListResponse {
  items: DeviceDto[];
}

export interface CreateDeviceResponse {
  id: string;
  name: string;
  /** Full device token "{id}.{secret}" — shown ONCE. */
  token: string;
}
