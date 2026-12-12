import { useEffect, useState } from "react";
import { fetchLandslides } from "../services/landslideService";
import { LandslideEventDoc, LocationDoc } from "../types";
import { LoadingState } from "../components/LoadingState";
import { EmptyState } from "../components/EmptyState";

const SEVERITY_COLORS: Record<string, string> = {
  MINOR: "#eab308",
  MODERATE: "#f97316",
  MAJOR: "#ef4444",
  CATASTROPHIC: "#991b1b",
};

export function HistoricalPanel({ location }: { location: LocationDoc }) {
  const [events, setEvents] = useState<LandslideEventDoc[] | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchLandslides({ state: location.state, district: location.district }).then((data) => {
      if (mounted) setEvents(data);
    });
    return () => {
      mounted = false;
    };
  }, [location.state, location.district]);

  if (events === null) return <LoadingState label="Loading historical landslide events…" />;
  if (events.length === 0) return <EmptyState label="No historical landslide events recorded for this district." />;

  return (
    <div className="flex flex-col gap-2">
      {events.map((e) => (
        <div key={e._id} className="rounded border border-command-border bg-command-panel px-3 py-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-command-text">{new Date(e.date).toLocaleDateString()}</span>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
              style={{ color: SEVERITY_COLORS[e.severity], backgroundColor: `${SEVERITY_COLORS[e.severity]}22` }}
            >
              {e.severity}
            </span>
          </div>
          <p className="mt-1 text-xs text-command-muted">{e.description}</p>
          {e.rainfallAtEvent && (
            <div className="mt-1 text-[11px] text-command-muted">Rainfall at event: {e.rainfallAtEvent}mm</div>
          )}
        </div>
      ))}
      <p className="text-[11px] text-command-muted">Sample/demo historical records — not official government observations.</p>
    </div>
  );
}
