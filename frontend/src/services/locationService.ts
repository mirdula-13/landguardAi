import { api } from "./api";
import { LocationDoc } from "../types";

export async function searchLocations(q: string) {
  const { data } = await api.get<{ locations: LocationDoc[] }>("/locations/search", { params: { q } });
  return data.locations;
}

export async function listLocations() {
  const { data } = await api.get<{ locations: LocationDoc[] }>("/locations");
  return data.locations;
}

export async function getLocation(id: string) {
  const { data } = await api.get<{ location: LocationDoc }>(`/locations/${id}`);
  return data.location;
}
