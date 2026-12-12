import { RankedRisk } from "../types";
import { RiskBadge } from "./RiskBadge";
import { riskColor } from "../utils/riskDisplay";

export function PriorityRiskList({
  results,
  selectedId,
  onSelect,
}: {
  results: RankedRisk[];
  selectedId?: string;
  onSelect: (r: RankedRisk) => void;
}) {
  return (
    <div className="flex flex-col divide-y divide-command-border">
      {results.map((r, idx) => (
        <button
          key={r.locationId}
          onClick={() => onSelect(r)}
          className={`flex items-center justify-between gap-3 px-3 py-3 text-left transition hover:bg-white/5 ${
            selectedId === r.locationId ? "bg-white/5" : ""
          }`}
          style={{ borderLeft: `3px solid ${selectedId === r.locationId ? riskColor(r.riskLevel) : "transparent"}` }}
        >
          <div className="flex items-center gap-3">
            <span className="w-5 text-xs font-mono text-command-muted">#{idx + 1}</span>
            <div>
              <div className="text-sm font-medium text-command-text">{r.city}</div>
              <div className="text-xs text-command-muted">{r.state}</div>
            </div>
          </div>
          <RiskBadge level={r.riskLevel} score={r.riskScore} />
        </button>
      ))}
    </div>
  );
}
