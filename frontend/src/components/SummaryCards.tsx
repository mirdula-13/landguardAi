import { RankedRisk } from "../types";

export function SummaryCards({ results, activeAlerts }: { results: RankedRisk[]; activeAlerts: number }) {
  const critical = results.filter((r) => r.riskLevel === "CRITICAL").length;
  const veryHigh = results.filter((r) => r.riskLevel === "VERY_HIGH").length;
  const monitored = results.length;

  const cards = [
    { label: "Critical Areas", value: critical, color: "#991b1b" },
    { label: "Very High Areas", value: veryHigh, color: "#ef4444" },
    { label: "Active Alerts", value: activeAlerts, color: "#f97316" },
    { label: "Areas Under Monitoring", value: monitored, color: "#3b82f6" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded border border-command-border bg-command-panel px-4 py-3">
          <div className="text-2xl font-semibold" style={{ color: c.color }}>
            {c.value}
          </div>
          <div className="mt-1 text-xs text-command-muted">{c.label}</div>
        </div>
      ))}
    </div>
  );
}
