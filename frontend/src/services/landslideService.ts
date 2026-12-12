import { api } from "./api";
import { LandslideEventDoc } from "../types";

export async function fetchLandslides(params?: { state?: string; district?: string }) {
  const { data } = await api.get<{ events: LandslideEventDoc[] }>("/landslides", { params });
  return data.events;
}
