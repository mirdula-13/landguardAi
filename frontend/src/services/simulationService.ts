import { api } from "./api";

export async function runSimulation(locationId: string, rainfallScenario: "NORMAL" | "HEAVY" | "EXTREME") {
  const { data } = await api.post("/simulation/run", { locationId, rainfallScenario });
  return data;
}
