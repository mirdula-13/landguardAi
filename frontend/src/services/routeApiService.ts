import { api } from "./api";

export interface RouteOption {
  label: "PRIMARY_RECOMMENDED" | "ALTERNATIVE";
  distanceKm: number;
  durationMinutes: number;
  riskWarnings: string[];
  routeRiskScore: number;
  shelter: { id: string; name: string };
}

export async function recommendRoutes(lat: number, lng: number, locationId?: string) {
  const { data } = await api.post<{ routes: RouteOption[]; disclaimer: string }>("/routes/recommend", {
    lat,
    lng,
    locationId,
  });
  return data;
}
