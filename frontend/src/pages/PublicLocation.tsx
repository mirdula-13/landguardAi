import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { fetchLocationRisk } from "../services/riskService";
import { fetchShelters } from "../services/shelterService";
import { LocationDoc, RiskPredictionDoc, ShelterDoc } from "../types";
import { RiskBadge } from "../components/RiskBadge";
import { FiveDayOutlookChart } from "../charts/FiveDayOutlookChart";
import { ShelterList } from "../features/ShelterList";
import { LoadingState } from "../components/LoadingState";
import { ErrorState } from "../components/ErrorState";

export function PublicLocation() {
  const { id } = useParams<{ id: string }>();
  const [location, setLocation] = useState<LocationDoc | null>(null);
  const [prediction, setPrediction] = useState<RiskPredictionDoc | null>(null);
  const [shelters, setShelters] = useState<ShelterDoc[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchLocationRisk(id)
      .then((data) => {
        setLocation(data.location);
        setPrediction(data.prediction);
        return fetchShelters({ state: data.location.state });
      })
      .then(setShelters)
      .catch((err) => setError(err.response?.data?.error || "Unable to load risk information for this location."));
  }, [id]);

  if (error) return <div className="px-6 py-10"><ErrorState label={error} /></div>;
  if (!location || !prediction) return <LoadingState label="Loading…" />;

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="text-xs uppercase tracking-wide text-command-muted">{location.state}</div>
      <h1 className="text-2xl font-bold">{location.city}</h1>
      <div className="mt-2">
        <RiskBadge level={prediction.riskLevel} score={prediction.riskScore} />
      </div>

      <p className="mt-4 text-sm text-command-muted">
        Current risk is assessed as <strong className="text-command-text">{prediction.riskLevel.replace("_", " ").toLowerCase()}</strong> based
        on recent rainfall, forecast conditions, and terrain factors for this area.
      </p>

      {prediction.explanation.length > 0 && (
        <div className="mt-4 rounded border border-command-border bg-command-panel p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-command-muted">Why is risk elevated?</div>
          <ul className="mt-2 list-disc pl-4 text-sm text-command-text">
            {prediction.explanation.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 rounded border border-command-border bg-command-panel p-4">
        <FiveDayOutlookChart data={prediction.forecast} />
      </div>

      <div className="mt-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-command-muted">Nearby Shelters</div>
        <ShelterList shelters={shelters} />
      </div>

      <p className="mt-6 rounded bg-white/5 px-3 py-2 text-xs text-command-muted">
        This information is intended for general awareness. Always follow official evacuation instructions and
        local authority guidance during an emergency.
      </p>
    </div>
  );
}
