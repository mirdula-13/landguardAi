import { useState } from "react";
import { runSimulation } from "../services/simulationService";
import { LocationDoc } from "../types";
import { LoadingState } from "../components/LoadingState";
import { ErrorState } from "../components/ErrorState";
import { SimulationMap } from "../components/SimulationMap";

type Scenario = "NORMAL" | "HEAVY" | "EXTREME";

export function SimulationPanel({ location }: { location: LocationDoc }) {
  const [scenario, setScenario] = useState<Scenario>("HEAVY");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  async function handleRun() {
    setLoading(true);
    setError(null);
    setResult(null);
    setPlaying(false);

    try {
      const data = await runSimulation(location._id, scenario);

      setResult(data.simulation);

      // Start visual simulation after backend result arrives
      setTimeout(() => {
        setPlaying(true);
      }, 150);
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
          "Simulation service temporarily unavailable."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleReplay() {
    setPlaying(false);

    setTimeout(() => {
      setPlaying(true);
    }, 100);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="text-xs font-medium uppercase tracking-wide text-command-muted">
        Impact Simulation — "What If?"
      </div>

      {/* Scenario controls */}
      <div className="flex flex-wrap gap-2">
        {(["NORMAL", "HEAVY", "EXTREME"] as Scenario[]).map((s) => (
          <button
            key={s}
            onClick={() => {
              setScenario(s);
              setResult(null);
              setPlaying(false);
            }}
            className={`rounded px-2.5 py-1 text-xs font-medium transition ${
              scenario === s
                ? "bg-blue-600 text-white"
                : "bg-white/5 text-command-muted hover:bg-white/10"
            }`}
          >
            {s}
          </button>
        ))}

        <button
          onClick={handleRun}
          disabled={loading}
          className="ml-auto rounded bg-orange-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Running..." : "Run Scenario"}
        </button>
      </div>

      {/* Scenario explanation */}
      <div className="rounded border border-command-border bg-white/[0.03] px-3 py-2">
        <div className="text-[11px] font-semibold text-command-text">
          {scenario === "NORMAL"
            ? "Normal rainfall scenario"
            : scenario === "HEAVY"
              ? "Heavy rainfall scenario"
              : "Extreme rainfall scenario"}
        </div>

        <div className="mt-1 text-[10px] leading-relaxed text-command-muted">
          The system simulates how increasing rainfall could expand the
          potential landslide impact zone around {location.city}.
        </div>
      </div>

      {loading && <LoadingState label="Running scenario simulation…" />}

      {error && <ErrorState label={error} />}

      {/* Animated simulation */}
      {result && !loading && (
        <>
          <SimulationMap
            location={location}
            severity={result.severity ?? 0}
            scenario={scenario}
            playing={playing}
          />

          {/* Replay button */}
          <div className="flex items-center justify-between">
            <div className="text-[10px] text-command-muted">
              Animated scenario visualization
            </div>

            <button
              onClick={handleReplay}
              className="rounded border border-command-border bg-white/5 px-2.5 py-1 text-[10px] font-medium text-command-text hover:bg-white/10"
            >
              ↻ Replay Simulation
            </button>
          </div>

          {/* Impact result */}
          <div className="rounded border border-command-border bg-command-panel px-3 py-3">
            <div className="text-xs font-semibold text-orange-400">
              SCENARIO IMPACT
            </div>

            <p className="mt-1 text-sm leading-relaxed text-command-text">
              {result.estimatedImpact?.summary}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded bg-white/5 p-2">
                <div className="text-command-muted">
                  Settlements affected
                </div>
                <div className="mt-1 font-semibold text-command-text">
                  {result.estimatedImpact?.settlementsAffected ?? 0}
                </div>
              </div>

              <div className="rounded bg-white/5 p-2">
                <div className="text-command-muted">Roads affected</div>
                <div className="mt-1 font-semibold text-red-400">
                  {result.affectedRoads?.length ?? 0}
                </div>
              </div>

              <div className="rounded bg-white/5 p-2">
                <div className="text-command-muted">Shelters affected</div>
                <div className="mt-1 font-semibold text-yellow-400">
                  {result.affectedShelters?.length ?? 0}
                </div>
              </div>

              <div className="rounded bg-white/5 p-2">
                <div className="text-command-muted">Scenario severity</div>
                <div className="mt-1 font-semibold text-orange-400">
                  {result.severity}/100
                </div>
              </div>
            </div>

            {result.estimatedImpact?.estimatedPopulationInZone != null && (
              <div className="mt-2 rounded bg-white/5 p-2 text-xs">
                <div className="text-command-muted">
                  Estimated population in impact zone
                </div>
                <div className="mt-1 font-semibold text-command-text">
                  {result.estimatedImpact.estimatedPopulationInZone.toLocaleString()}
                </div>
              </div>
            )}

            <div className="mt-3 rounded border border-yellow-500/20 bg-yellow-500/5 px-2 py-2 text-[10px] leading-relaxed text-yellow-500">
              Scenario simulation — not a physical prediction. This
              visualization is intended for preparedness and decision-support
              purposes.
            </div>
          </div>
        </>
      )}
    </div>
  );
}