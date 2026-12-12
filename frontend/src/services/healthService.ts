import { api } from "./api";
import { SystemHealth } from "../types";

export async function fetchHealth() {
  const { data } = await api.get<SystemHealth>("/health");
  return data;
}
