import { useState } from "react";
import { createAlert } from "../services/alertService";
import { LocationDoc, RiskPredictionDoc } from "../types";
import { useAuth } from "../hooks/useAuth";

export function AlertPanel({
  location,
  prediction,
}: {
  location: LocationDoc;
  prediction: RiskPredictionDoc;
}) {
  const { user } = useAuth();
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canApprove = user?.role === "ADMIN" || user?.role === "GOVERNMENT_OFFICER";

  async function handleCreateAlert() {
    setCreating(true);
    setError(null);
    try {
      const severityMap: Record<string, string> = {
        CRITICAL: "CRITICAL",
        VERY_HIGH: "HIGH_PRIORITY",
        HIGH: "WARNING",
        MODERATE: "ADVISORY",
        LOW: "ADVISORY",
      };
      await createAlert({
        locationId: location._id,
        severity: severityMap[prediction.riskLevel],
        title: `${prediction.riskLevel.replace("_", " ")} landslide risk — ${location.city}, ${location.state}`,
        message: `Risk: ${prediction.riskScore}/100 — ${prediction.riskLevel.replace("_", " ")}. Follow official evacuation instructions.`,
        reason: prediction.explanation.join("; "),
      });
      setCreated(true);
    } catch (err: any) {
      setError(err.response?.data?.error || "Unable to create alert.");
    } finally {
      setCreating(false);
    }
  }

  if (!canApprove) return null;

  return (
    <div className="rounded border border-command-border bg-command-panel px-3 py-2.5">
      <div className="mb-2 text-xs font-medium uppercase tracking-wide text-command-muted">Create / Approve Alert</div>
      {created ? (
        <div className="text-sm text-green-400">Alert created and sent to subscribers.</div>
      ) : (
        <button
          onClick={handleCreateAlert}
          disabled={creating}
          className="rounded bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50"
        >
          {creating ? "Sending…" : `Create ${prediction.riskLevel.replace("_", " ")} Alert`}
        </button>
      )}
      {error && <div className="mt-1 text-xs text-red-400">{error}</div>}
    </div>
  );
}
