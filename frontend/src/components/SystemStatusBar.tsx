import { useSystemHealth } from "../hooks/useSystemHealth";

const LABELS: Record<string, string> = {
  WEATHER_API: "Weather API",
  DATABASE: "Database",
  ML_SERVICE: "ML Service",
  ROUTING_SERVICE: "Routing",
  NOTIFICATION_SERVICE: "Notifications",
};

export function SystemStatusBar() {
  const health = useSystemHealth();

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-command-muted">
      {health ? (
        Object.entries(health.services).map(([key, status]) => (
          <span key={key} className="flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status === "ONLINE" ? "bg-green-500" : status === "DEGRADED" ? "bg-yellow-500" : "bg-red-500"
              }`}
            />
            {LABELS[key] || key}
          </span>
        ))
      ) : (
        <span>Checking system status…</span>
      )}
      {health?.demoMode && (
        <span className="rounded border border-yellow-700/50 bg-yellow-900/20 px-2 py-0.5 text-yellow-400">
          DEMO MODE
        </span>
      )}
    </div>
  );
}
