export type Provider = 'uber' | 'ola' | 'rapido';

export type VehicleType =
  | 'bike'
  | 'auto'
  | 'cab_mini'
  | 'cab_sedan'
  | 'cab_suv'
  | 'other';

export interface LocationPoint {
  label: string;
  shortName?: string;
  lat: number;
  lng: number;
  placeId?: string;
}

export interface RouteQuery {
  pickup: LocationPoint;
  drop: LocationPoint;
  distanceKm?: number;
  durationMin?: number;
}

export type EstimateStatus = 'available' | 'insufficient_data' | 'no_data';

export type EstimateConfidence = 'high' | 'medium' | 'low' | 'none';

export interface FareEstimateResult {
  provider: Provider;
  vehicleType: VehicleType;
  status: EstimateStatus;
  medianInr: number | null;
  lowInr: number | null;
  highInr: number | null;
  indicativeLowInr: number | null;
  indicativeHighInr: number | null;
  reportCount: number;
  lastReportedAt: string | null;
  confidence: EstimateConfidence;
  message: string;
}

export interface FareReportRecord {
  id: string;
  routeId: string;
  provider: Provider;
  vehicleType: VehicleType;
  fareInr: number;
  notes: string | null;
  createdAt: string;
}

export interface FareReportInput {
  pickup: LocationPoint;
  drop: LocationPoint;
  provider: Provider;
  vehicleType: VehicleType;
  fareInr: number;
  notes?: string;
}

export interface SavedRouteItem {
  id: string;
  routeId: string;
  nickname: string;
  pickup: LocationPoint;
  drop: LocationPoint;
  createdAt: string;
}

export interface RecentSearchItem {
  id: string;
  pickup: LocationPoint;
  drop: LocationPoint;
  searchedAt: string;
}
