import { useEffect, useState } from "react";
import { fetchActiveAlerts } from "../services/alertService";
import { AlertDoc } from "../types";
import { LoadingState } from "../components/LoadingState";
import { EmptyState } from "../components/EmptyState";

const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: "#991b1b",
  HIGH_PRIORITY: "#ef4444",
  WARNING: "#f97316",
  ADVISORY: "#eab308",
};

export function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertDoc[] | null>(null);

  useEffect(() => {
    fetchActiveAlerts().then(setAlerts);
  }, []);

  if (alerts === null) return <LoadingState label="Loading alerts…" />;
  if (alerts.length === 0) return <EmptyState label="No active alerts." />;

  return (
    <div className="mx-auto max-w-3xl px-6 py-6">
      <h1 className="mb-4 text-lg font-semibold">Alert History</h1>
      <div className="flex flex-col gap-3">
        {alerts.map((a) => {
          const loc = typeof a.locationId === "object" ? a.locationId : null;
          return (
            <div key={a._id} className="rounded border border-command-border bg-command-panel p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{a.title}</span>
                <span
                  className="rounded px-2 py-0.5 text-[10px] font-semibold"
                  style={{ color: SEVERITY_COLORS[a.severity], backgroundColor: `${SEVERITY_COLORS[a.severity]}22` }}
                >
                  {a.severity.replace("_", " ")}
                </span>
              </div>
              {loc && <div className="mt-0.5 text-xs text-command-muted">{loc.city}, {loc.state}</div>}
              <pre className="mt-2 whitespace-pre-wrap text-xs text-command-muted">{a.message}</pre>
              <div className="mt-2 text-[10px] text-command-muted">
                Created {new Date(a.createdAt).toLocaleString()} · Expires {new Date(a.expiresAt).toLocaleString()}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
