import { useEffect, useState } from "react";
import SimulationMap from "../components/SimulationMap";
import { api } from "../services/api";

type Scenario = "NORMAL" | "HEAVY" | "EXTREME";

interface Location {
  _id: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
}

interface SimulationResult {
  _id: string;
  rainfallScenario: Scenario;
  severity: number;
  affectedZones: any;
  affectedRoads: string[];
  affectedShelters: string[];
  estimatedImpact: {
    settlementsAffected: number;
    estimatedPopulationInZone?: number;
    summary: string;
  };
}

export default function Simulation() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocation, setSelectedLocation] =
    useState<Location | null>(null);

  const [scenario, setScenario] = useState<Scenario>("HEAVY");

  const [simulation, setSimulation] =
    useState<SimulationResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    loadLocations();
  }, []);

  async function loadLocations() {
    try {
      const response = await api.get("/locations");

      const data =
        response.data.locations ||
        response.data.results ||
        response.data;

      setLocations(data);

      if (data.length > 0) {
        setSelectedLocation(data[0]);
      }
    } catch (err) {
      console.error(err);
      setError("Unable to load locations.");
    }
  }

  async function runSimulation() {
    if (!selectedLocation) {
      setError("Please select a location.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSimulation(null);
      setProgress(0);
      setPlaying(false);

      const response = await api.post("/simulation/run", {
        locationId: selectedLocation._id,
        rainfallScenario: scenario,
      });

      const result = response.data.simulation;

      setSimulation(result);

      // Start visual animation
      setPlaying(true);
      setProgress(0);

      let current = 0;

      const timer = window.setInterval(() => {
        current += 2;

        setProgress(current);

        if (current >= 100) {
          window.clearInterval(timer);
          setProgress(100);
          setPlaying(false);
        }
      }, 100);
    } catch (err: any) {
      console.error(err);

      setError(
        err?.response?.data?.message ||
          "Simulation failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const severity = simulation?.severity ?? 0;

  return (
    <div className="min-h-screen bg-[#080c12] px-6 py-6 text-white">
      {/* Header */}
      <div className="mb-6">
        <div className="text-sm font-medium uppercase tracking-[0.25em] text-emerald-400">
          LandGuard AI
        </div>

        <h1 className="mt-2 text-3xl font-bold">
          Landslide Impact Simulation
        </h1>

        <p className="mt-2 max-w-3xl text-slate-400">
          Simulate how different rainfall scenarios may affect
          vulnerable zones, roads, settlements and emergency
          infrastructure.
        </p>
      </div>

      {/* Controls */}
      <div className="mb-6 grid gap-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 md:grid-cols-3">
        {/* Location */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Simulation Location
          </label>

          <select
            value={selectedLocation?._id || ""}
            onChange={(e) => {
              const location = locations.find(
                (item) => item._id === e.target.value
              );

              setSelectedLocation(location || null);
              setSimulation(null);
              setProgress(0);
            }}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none"
          >
            {locations.map((location) => (
              <option key={location._id} value={location._id}>
                {location.city}, {location.state}
              </option>
            ))}
          </select>
        </div>

        {/* Scenario */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Rainfall Scenario
          </label>

          <select
            value={scenario}
            onChange={(e) =>
              setScenario(e.target.value as Scenario)
            }
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none"
          >
            <option value="NORMAL">NORMAL</option>
            <option value="HEAVY">HEAVY</option>
            <option value="EXTREME">EXTREME</option>
          </select>
        </div>

        {/* Button */}
        <div className="flex items-end">
          <button
            onClick={runSimulation}
            disabled={loading || !selectedLocation}
            className="w-full rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Running Simulation..." : "▶ Run Simulation"}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-5 rounded-xl border border-red-900 bg-red-950/40 p-4 text-red-300">
          {error}
        </div>
      )}

      {/* Map */}
      {selectedLocation && (
        <div className="mb-6">
          <SimulationMap
            latitude={selectedLocation.latitude}
            longitude={selectedLocation.longitude}
            severity={severity}
            rainfallScenario={scenario}
            affectedZones={simulation?.affectedZones}
            playing={playing}
            progress={progress}
          />
        </div>
      )}

      {/* Results */}
      {simulation && (
        <>
          <div className="mb-6 grid gap-4 md:grid-cols-4">
            <StatCard
              title="Scenario"
              value={simulation.rainfallScenario}
            />

            <StatCard
              title="Severity"
              value={`${simulation.severity}/100`}
            />

            <StatCard
              title="Affected Roads"
              value={simulation.affectedRoads?.length ?? 0}
            />

            <StatCard
              title="Affected Shelters"
              value={simulation.affectedShelters?.length ?? 0}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Impact */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
              <h2 className="mb-4 text-xl font-semibold">
                Estimated Impact
              </h2>

              <div className="space-y-4">
                <div>
                  <div className="text-sm text-slate-400">
                    Settlements affected
                  </div>

                  <div className="text-3xl font-bold">
                    {
                      simulation.estimatedImpact
                        ?.settlementsAffected ?? 0
                    }
                  </div>
                </div>

                <div>
                  <div className="text-sm text-slate-400">
                    Estimated population in zone
                  </div>

                  <div className="text-3xl font-bold">
                    {
                      simulation.estimatedImpact
                        ?.estimatedPopulationInZone ?? "N/A"
                    }
                  </div>
                </div>

                <p className="border-t border-slate-800 pt-4 text-sm leading-6 text-slate-400">
                  {simulation.estimatedImpact?.summary ||
                    "No additional impact summary available."}
                </p>
              </div>
            </div>

            {/* Explanation */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
              <h2 className="mb-4 text-xl font-semibold">
                Simulation Interpretation
              </h2>

              <div className="space-y-3 text-sm leading-6 text-slate-300">
                <p>
                  The selected{" "}
                  <strong>{simulation.rainfallScenario}</strong>{" "}
                  rainfall scenario was applied to the selected
                  location.
                </p>

                <p>
                  The scenario produced a simulated severity of{" "}
                  <strong>{simulation.severity}/100</strong>.
                </p>

                <p>
                  The map visualizes the potentially affected area
                  and expands the impact zone during the simulation
                  playback.
                </p>

                <div className="mt-5 rounded-xl border border-amber-900/50 bg-amber-950/20 p-4 text-amber-300">
                  ⚠️ Scenario simulation only. This is not a physical
                  prediction and does not replace geological
                  assessment or emergency authority instructions.
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {!simulation && !loading && (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/40 p-12 text-center">
          <div className="text-4xl">🌧️</div>

          <h2 className="mt-4 text-xl font-semibold">
            Ready to simulate
          </h2>

          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">
            Select a location and rainfall scenario, then run the
            simulation to visualize potential impact zones.
          </p>
        </div>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: string | number;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
      <div className="text-sm text-slate-400">{title}</div>
      <div className="mt-2 text-2xl font-bold">{value}</div>
    </div>
  );
}