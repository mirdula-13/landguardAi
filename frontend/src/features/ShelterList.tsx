import { ShelterDoc } from "../types";

const STATUS_COLORS: Record<string, string> = {
  AVAILABLE: "#22c55e",
  NEAR_FULL: "#eab308",
  FULL: "#ef4444",
  UNAVAILABLE: "#6b7280",
};

export function ShelterList({ shelters }: { shelters: ShelterDoc[] }) {
  if (shelters.length === 0) {
    return <div className="py-4 text-center text-sm text-command-muted">No shelters found nearby.</div>;
  }
  return (
    <div className="flex flex-col gap-2">
      {shelters.map((s) => {
        const occupancyPct = Math.round((s.currentOccupancy / s.capacity) * 100);
        return (
          <div key={s._id} className="rounded border border-command-border bg-command-panel px-3 py-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-command-text">{s.name}</span>
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                style={{ color: STATUS_COLORS[s.status], backgroundColor: `${STATUS_COLORS[s.status]}22` }}
              >
                {s.status.replace("_", " ")}
              </span>
            </div>
            <div className="mt-1 text-xs text-command-muted">
              {s.district}, {s.state} · Capacity {s.currentOccupancy}/{s.capacity} ({occupancyPct}%)
            </div>
            {s.facilities.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {s.facilities.map((f) => (
                  <span key={f} className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-command-muted">
                    {f}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
