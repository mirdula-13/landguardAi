import { api } from "./api";
import { ShelterDoc } from "../types";

export async function fetchShelters(params?: { state?: string; district?: string }) {
  const { data } = await api.get<{ shelters: ShelterDoc[] }>("/shelters", { params });
  return data.shelters;
}
