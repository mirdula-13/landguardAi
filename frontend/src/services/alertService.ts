import { api } from "./api";
import { AlertDoc } from "../types";

export async function fetchActiveAlerts() {
  const { data } = await api.get<{ alerts: AlertDoc[] }>("/alerts/active");
  return data.alerts;
}

export async function createAlert(payload: {
  locationId: string;
  severity: string;
  title: string;
  message: string;
  reason: string;
}) {
  const { data } = await api.post<{ alert: AlertDoc }>("/alerts", payload);
  return data.alert;
}
