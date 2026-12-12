import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export function RainfallTrendChart({ data }: { data: Array<{ date: string; precipitationSum: number }> }) {
  return (
    <div>
      <div className="mb-1 text-xs font-medium uppercase tracking-wide text-command-muted">Rainfall Forecast (mm/day)</div>
      <ResponsiveContainer width="100%" height={140}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#232b36" />
          <XAxis dataKey="date" stroke="#8b98a5" fontSize={10} />
          <YAxis stroke="#8b98a5" fontSize={11} />
          <Tooltip contentStyle={{ background: "#121821", border: "1px solid #232b36", fontSize: 12 }} />
          <Line type="monotone" dataKey="precipitationSum" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
