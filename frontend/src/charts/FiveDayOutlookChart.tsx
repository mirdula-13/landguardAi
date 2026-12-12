import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from "recharts";
import { riskColor } from "../utils/riskDisplay";

interface OutlookPoint {
  day: number;
  date: string;
  riskScore: number;
  riskLevel: string;
}

export function FiveDayOutlookChart({ data }: { data: OutlookPoint[] }) {
  return (
    <div>
      <div className="mb-1 text-xs font-medium uppercase tracking-wide text-command-muted">5-Day Risk Outlook</div>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#232b36" />
          <XAxis
            dataKey="day"
            tickFormatter={(d) => `Day ${d}`}
            stroke="#8b98a5"
            fontSize={11}
          />
          <YAxis domain={[0, 100]} stroke="#8b98a5" fontSize={11} />
          <Tooltip
            contentStyle={{ background: "#121821", border: "1px solid #232b36", fontSize: 12 }}
            formatter={(value: number, _name, props: any) => [`${value}/100 (${props.payload.riskLevel.replace("_", " ")})`, "Risk score"]}
            labelFormatter={(d) => `Day ${d}`}
          />
          <Bar dataKey="riskScore" radius={[3, 3, 0, 0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={riskColor(entry.riskLevel as any)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="mt-1 text-[11px] text-command-muted">
        Probability / risk estimate based on available environmental, terrain, historical and forecast data.
      </p>
    </div>
  );
}
