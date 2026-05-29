export interface PricePointDto {
  id: string;
  shape: string;
  caratBucket: string;
  color: string;
  clarity: string;
  source: string;
  pricePerCt: number;
  recordedAt: string;
}

export interface PricePointsResponse {
  /** The carat bucket the requested carat weight falls into. */
  bucket: string;
  points: PricePointDto[];
}
