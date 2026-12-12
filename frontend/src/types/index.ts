export type UserRole = "ADMIN" | "GOVERNMENT_OFFICER" | "EMERGENCY_RESPONDER" | "PUBLIC_USER";

export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "VERY_HIGH" | "CRITICAL";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface LocationDoc {
  _id: string;
  state: string;
  district: string;
  city: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  slope?: number;
  terrainSusceptibility?: number;
  population?: number;
  isDemoData?: boolean;
}

export interface RankedRisk {
  locationId: string;
  state: string;
  district: string;
  city: string;
  latitude: number;
  longitude: number;
  riskScore: number;
  riskLevel: RiskLevel;
  timestamp: string;
}

export interface RiskPredictionDoc {
  _id: string;
  locationId: string;
  timestamp: string;
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: number;
  factors: {
    rainfall: number;
    forecastRainfall: number;
    slope: number;
    soilMoisture: number;
    historicalRisk: number;
    terrainRisk: number;
  };
  forecast: Array<{ day: number; date: string; riskScore: number; riskLevel: RiskLevel }>;
  explanation: string[];
  modelVersion: string;
  source: "ML_MODEL" | "FALLBACK_RULE_ENGINE";
}

export interface WeatherDoc {
  fetchedAt: string;
  temperature?: number;
  humidity?: number;
  windSpeed?: number;
  weatherCondition?: string;
  rainfall24h: number;
  rainfall72h: number;
  forecastRainfall: number;
  dailyForecast: Array<{ date: string; precipitationSum: number }>;
  isStale: boolean;
}

export interface AlertDoc {
  _id: string;
  locationId: LocationDoc | string;
  severity: "ADVISORY" | "WARNING" | "HIGH_PRIORITY" | "CRITICAL";
  title: string;
  message: string;
  reason: string;
  createdAt: string;
  expiresAt: string;
  status: string;
}

export interface ShelterDoc {
  _id: string;
  name: string;
  state: string;
  district: string;
  latitude: number;
  longitude: number;
  capacity: number;
  currentOccupancy: number;
  facilities: string[];
  status: string;
}

export interface LandslideEventDoc {
  _id: string;
  locationId: LocationDoc;
  date: string;
  severity: "MINOR" | "MODERATE" | "MAJOR" | "CATASTROPHIC";
  description?: string;
  rainfallAtEvent?: number;
  fatalities?: number;
  peopleAffected?: number;
  isDemoData: boolean;
}

export interface SystemHealth {
  status: string;
  demoMode: boolean;
  services: Record<string, "ONLINE" | "OFFLINE" | "DEGRADED">;
  checkedAt: string;
}
