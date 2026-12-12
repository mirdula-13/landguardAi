import { api } from "./api";
import { RankedRisk, RiskPredictionDoc, LocationDoc } from "../types";

export async function fetchTopRisk(params?: { state?: string; riskLevel?: string; limit?: number }) {
  const { data } = await api.get<{ results: RankedRisk[] }>("/risk/top", { params });
  return data.results;
}

export async function fetchAllRisk() {
  const { data } = await api.get<{ results: RankedRisk[] }>("/risk");
  return data.results;
}

export async function fetchLocationRisk(locationId: string) {
  const { data } = await api.get<{ location: LocationDoc; prediction: RiskPredictionDoc; disclaimer: string }>(
    `/risk/${locationId}`
  );
  return data;
}

export async function fetchRiskHistory(locationId: string) {
  const { data } = await api.get<{ history: RiskPredictionDoc[] }>(`/risk/${locationId}/history`);
  return data.history;
}
