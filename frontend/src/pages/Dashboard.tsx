import { useEffect, useState, useCallback } from "react";
import { fetchTopRisk } from "../services/riskService";
import { fetchActiveAlerts } from "../services/alertService";
import { RankedRisk } from "../types";
import { RiskMap } from "../maps/RiskMap";
import { PriorityRiskList } from "../components/PriorityRiskList";
import { SummaryCards } from "../components/SummaryCards";
import { LoadingState } from "../components/LoadingState";
import { ErrorState } from "../components/ErrorState";
import { EmptyState } from "../components/EmptyState";
import { LocationDetailPanel } from "../features/LocationDetailPanel";

export function Dashboard() {
  const [results, setResults] = useState<RankedRisk[] | null>(null);
  const [activeAlertsCount, setActiveAlertsCount] = useState(0);
  const [selected, setSelected] = useState<RankedRisk | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    try {
      const [risk, alerts] = await Promise.all([fetchTopRisk({ limit: 50 }), fetchActiveAlerts()]);
      setResults(risk);
      setActiveAlertsCount(alerts.length);
      setLastUpdated(new Date());
      setError(null);
      // Auto-prioritize: select the highest-risk location by default, so officials
      // never have to manually inspect every state first.
      setSelected((prev) => prev ?? risk[0]);
    } catch (err: any) {
      setError(err.response?.data?.error || "Unable to load risk data. Showing last available information.");
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [load]);

  if (results === null && !error) return <LoadingState label="Loading priority risk areas…" />;

  return (
    <div className="grid h-full grid-cols-1 md:grid-cols-[340px_1fr_400px]">
      <aside className="flex flex-col overflow-hidden border-r border-command-border">
        <div className="border-b border-command-border px-3 py-2.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-command-muted">Priority Risk Areas</div>
          {lastUpdated && (
            <div className="text-[10px] text-command-muted">Last data update: {lastUpdated.toLocaleTimeString()}</div>
          )}
        </div>
        <div className="flex-1 overflow-y-auto">
          {error && <div className="p-3"><ErrorState label={error} /></div>}
          {results && results.length === 0 && <EmptyState label="No locations found. Run the seed script to load demo data." />}
          {results && results.length > 0 && (
            <PriorityRiskList results={results} selectedId={selected?.locationId} onSelect={setSelected} />
          )}
        </div>
      </aside>

      <main className="flex flex-col overflow-hidden">
        <div className="border-b border-command-border px-4 py-2.5">
          <SummaryCards results={results || []} activeAlerts={activeAlertsCount} />
        </div>
        <div className="flex-1">
          <RiskMap results={results || []} selected={selected} onSelect={setSelected} />
        </div>
      </main>

      <aside className="hidden overflow-hidden border-l border-command-border md:block">
        {selected ? (
          <LocationDetailPanel selected={selected} />
        ) : (
          <EmptyState label="Select a location to view details." />
        )}
      </aside>
    </div>
  );
}
