import { RiskLevel } from "../types";
import { riskColor, riskLabel } from "../utils/riskDisplay";

export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold tracking-wide"
      style={{ backgroundColor: `${riskColor(level)}22`, color: riskColor(level), border: `1px solid ${riskColor(level)}55` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: riskColor(level) }} />
      {riskLabel(level).toUpperCase()}
      {typeof score === "number" && <span className="text-command-muted font-normal">· {Math.round(score)}</span>}
    </span>
  );
}
