function levelFromValue(value: number, thresholds = [25, 50, 70]): "LOW" | "MODERATE" | "HIGH" | "VERY_HIGH" {
  if (value >= thresholds[2]) return "VERY_HIGH";
  if (value >= thresholds[1]) return "HIGH";
  if (value >= thresholds[0]) return "MODERATE";
  return "LOW";
}

const COLORS: Record<string, string> = {
  LOW: "#22c55e",
  MODERATE: "#eab308",
  HIGH: "#f97316",
  VERY_HIGH: "#ef4444",
};

export function FactorCard({ label, value, unit }: { label: string; value: number; unit?: string }) {
  const level = levelFromValue(value);
  return (
    <div className="rounded border border-command-border bg-command-panel px-3 py-2.5">
      <div className="text-xs text-command-muted">{label}</div>
      <div className="mt-1 flex items-baseline justify-between">
        <span className="text-sm font-semibold text-command-text">
          {value}
          {unit}
        </span>
        <span className="text-[11px] font-medium" style={{ color: COLORS[level] }}>
          {level.replace("_", " ")}
        </span>
      </div>
    </div>
  );
}
