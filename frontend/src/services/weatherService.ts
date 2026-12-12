import { api } from "./api";
import { WeatherDoc } from "../types";

export async function fetchWeather(locationId: string) {
  const { data } = await api.get<{ weather: WeatherDoc; degraded: boolean; message?: string }>(
    `/weather/${locationId}`
  );
  return data;
}
