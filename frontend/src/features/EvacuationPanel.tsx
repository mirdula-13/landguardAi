import { useState } from "react";
import { recommendRoutes, RouteOption } from "../services/routeApiService";
import { LocationDoc } from "../types";
import { LoadingState } from "../components/LoadingState";
import { ErrorState } from "../components/ErrorState";

export function EvacuationPanel({ location }: { location: LocationDoc }) {
  const [routes, setRoutes] = useState<RouteOption[] | null>(null);
  const [disclaimer, setDisclaimer] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFindRoutes() {
    setLoading(true);
    setError(null);
    try {
      const result = await recommendRoutes(location.latitude, location.longitude, location._id);
      setRoutes(result.routes);
      setDisclaimer(result.disclaimer);
    } catch (err: any) {
      setError(err.response?.data?.error || "Route service temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="text-xs font-medium uppercase tracking-wide text-command-muted">Evacuation Routes</div>
        <button
          onClick={handleFindRoutes}
          className="rounded bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-500"
        >
          Recommend Routes
        </button>
      </div>

      {loading && <LoadingState label="Calculating lower-risk routes…" />}
      {error && <ErrorState label={error} />}

      {routes && routes.length === 0 && !loading && (
        <div className="py-3 text-center text-xs text-command-muted">No shelters currently available to route to.</div>
      )}

      {routes && routes.length > 0 && (
        <div className="flex flex-col gap-2">
          {routes.map((r, i) => (
            <div key={i} className="rounded border border-command-border bg-command-panel px-3 py-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-400">
                  {r.label === "PRIMARY_RECOMMENDED" ? "PRIMARY RECOMMENDED ROUTE" : "ALTERNATIVE ROUTE"}
                </span>
                <span className="text-[11px] text-command-muted">Risk score: {r.routeRiskScore}</span>
              </div>
              <div className="mt-1 text-sm text-command-text">To {r.shelter.name}</div>
              <div className="text-xs text-command-muted">
                {r.distanceKm} km · ~{r.durationMinutes} min
              </div>
              {r.riskWarnings.length > 0 && (
                <div className="mt-1 text-xs text-orange-400">⚠ {r.riskWarnings.join("; ")}</div>
              )}
            </div>
          ))}
          <p className="text-[11px] text-command-muted">{disclaimer}</p>
        </div>
      )}
    </div>
  );
}
