import { useEffect, useState } from "react";
import {
  RankedRisk,
  LocationDoc,
  RiskPredictionDoc,
  WeatherDoc,
  ShelterDoc,
} from "../types";

import { fetchLocationRisk } from "../services/riskService";
import { fetchWeather } from "../services/weatherService";
import { fetchShelters } from "../services/shelterService";

import { RiskBadge } from "../components/RiskBadge";
import { FactorCard } from "../components/FactorCard";
import { LoadingState } from "../components/LoadingState";
import { ErrorState } from "../components/ErrorState";

import { FiveDayOutlookChart } from "../charts/FiveDayOutlookChart";
import { RainfallTrendChart } from "../charts/RainfallTrendChart";

import { ShelterList } from "./ShelterList";
import { EvacuationPanel } from "./EvacuationPanel";
import { SimulationPanel } from "./SimulationPanel";
import { HistoricalPanel } from "./HistoricalPanel";
import { AlertPanel } from "./AlertPanel";

import { timeAgo } from "../utils/riskDisplay";

type Tab =
  | "OVERVIEW"
  | "HISTORICAL"
  | "SIMULATION"
  | "SHELTERS_ROUTES"
  | "ALERT";

export function LocationDetailPanel({
  selected,
}: {
  selected: RankedRisk;
}) {
  const [location, setLocation] = useState<LocationDoc | null>(null);
  const [prediction, setPrediction] =
    useState<RiskPredictionDoc | null>(null);

  const [weather, setWeather] =
    useState<WeatherDoc | null>(null);

  const [shelters, setShelters] =
    useState<ShelterDoc[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("OVERVIEW");

  useEffect(() => {
    let mounted = true;

    setLoading(true);
    setError(null);
    setTab("OVERVIEW");

    /*
     * IMPORTANT:
     *
     * The selected object already contains the SAME
     * prediction displayed in the left Priority Risk Areas
     * list.
     *
     * We use that prediction here instead of calling
     * /risk/:locationId, because that endpoint recalculates
     * the risk using the live weather/risk engine.
     *
     * This prevents:
     *
     * LEFT  → CRITICAL 91
     * RIGHT → MODERATE 42
     *
     * and keeps both panels synchronized.
     */

    const rankingPrediction = {
      riskScore: selected.riskScore,
      riskLevel: selected.riskLevel,
      timestamp: selected.timestamp,

      /*
       * These factors are filled from the detailed endpoint
       * if available. They are temporarily kept as zero until
       * the location details are loaded.
       */
      factors: {
        rainfall: 0,
        forecastRainfall: 0,
        slope: 0,
        soilMoisture: 0,
        historicalRisk: 0,
        terrainRisk: 0,
      },

      forecast: [],

      explanation: [
        "Risk assessment loaded from the current ranked prediction.",
        "This value is synchronized with the Priority Risk Areas ranking.",
      ],

      modelVersion: "demo-v1",

      source: "FALLBACK_RULE_ENGINE",
    } as RiskPredictionDoc;

    setPrediction(rankingPrediction);

    /*
     * We still fetch the location details, weather and shelters.
     *
     * fetchLocationRisk is NOT used for the prediction anymore.
     * It is only used to obtain the location document.
     *
     * However, because the current API combines location and
     * prediction in one endpoint, we ignore riskData.prediction.
     */
    Promise.all([
      fetchLocationRisk(selected.locationId),
      fetchWeather(selected.locationId),
      fetchShelters({ state: selected.state }),
    ])
      .then(([riskData, weatherData, shelterData]) => {
        if (!mounted) return;

        /*
         * Use the location returned by the backend.
         */
        setLocation(riskData.location);

        /*
         * DO NOT use:
         *
         * setPrediction(riskData.prediction)
         *
         * because that prediction is freshly recalculated and
         * can differ from the ranked prediction.
         */

        /*
         * Keep the selected ranking score/level.
         *
         * But enrich the prediction with detailed factors and
         * forecast if the backend returned them.
         */
        setPrediction((current) => {
          if (!current) return current;

          return {
            ...current,

            factors: riskData.prediction?.factors ?? current.factors,

            forecast:
              riskData.prediction?.forecast ??
              current.forecast,

            explanation:
              riskData.prediction?.explanation?.length
                ? riskData.prediction.explanation
                : current.explanation,

            modelVersion:
              riskData.prediction?.modelVersion ??
              current.modelVersion,

            source: current.source,

            /*
             * VERY IMPORTANT:
             *
             * Keep these three values from the ranking API.
             */
            riskScore: selected.riskScore,
            riskLevel: selected.riskLevel,
            timestamp: selected.timestamp,
          };
        });

        setWeather(weatherData.weather);
        setShelters(shelterData);
      })
      .catch((err) => {
        if (mounted) {
          setError(
            err.response?.data?.error ||
              "Unable to load location details."
          );
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [
    selected.locationId,
    selected.riskScore,
    selected.riskLevel,
    selected.timestamp,
    selected.state,
  ]);

  if (loading) {
    return (
      <LoadingState
        label={`Loading ${selected.city}…`}
      />
    );
  }

  if (error) {
    return <ErrorState label={error} />;
  }

  if (!location || !prediction) {
    return null;
  }

  const TABS: { key: Tab; label: string }[] = [
    {
      key: "OVERVIEW",
      label: "Overview",
    },
    {
      key: "HISTORICAL",
      label: "Historical",
    },
    {
      key: "SIMULATION",
      label: "Simulation",
    },
    {
      key: "SHELTERS_ROUTES",
      label: "Shelters & Routes",
    },
    {
      key: "ALERT",
      label: "Alert",
    },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden">

      {/* =====================================================
          LOCATION HEADER
      ===================================================== */}

      <div className="border-b border-command-border px-4 py-3">

        <div className="text-xs uppercase tracking-wide text-command-muted">
          {location.state}
        </div>

        <div className="text-lg font-semibold text-command-text">
          {location.city}
        </div>

        <div className="mt-1.5 flex items-center gap-2">

          <RiskBadge
            level={prediction.riskLevel}
            score={prediction.riskScore}
          />

          <span className="text-[11px] text-command-muted">
            {prediction.source === "ML_MODEL"
              ? "AI prediction (prototype model)"
              : "Demo risk assessment"}{" "}
            · updated {timeAgo(prediction.timestamp)}
          </span>

        </div>

        {weather?.isStale && (
          <div className="mt-1 text-[11px] text-yellow-500">
            Showing last available data.
          </div>
        )}

      </div>

      {/* =====================================================
          TABS
      ===================================================== */}

      <div className="flex gap-1 overflow-x-auto border-b border-command-border px-3 py-2 text-xs">

        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap rounded px-2.5 py-1 font-medium ${
              tab === t.key
                ? "bg-blue-600 text-white"
                : "text-command-muted hover:bg-white/5"
            }`}
          >
            {t.label}
          </button>
        ))}

      </div>

      {/* =====================================================
          CONTENT
      ===================================================== */}

      <div className="flex-1 overflow-y-auto px-4 py-3">

        {/* ===================================================
            OVERVIEW
        =================================================== */}

        {tab === "OVERVIEW" && (
          <div className="flex flex-col gap-4">

            <div>

              <div className="mb-1 text-xs font-medium uppercase tracking-wide text-command-muted">
                Why is this area at risk?
              </div>

              <div className="grid grid-cols-2 gap-2">

                <FactorCard
                  label="Rainfall (24h)"
                  value={prediction.factors.rainfall}
                  unit="mm"
                />

                <FactorCard
                  label="Forecast rainfall"
                  value={prediction.factors.forecastRainfall}
                  unit="mm"
                />

                <FactorCard
                  label="Slope"
                  value={prediction.factors.slope}
                  unit="°"
                />

                <FactorCard
                  label="Soil moisture"
                  value={prediction.factors.soilMoisture}
                  unit="%"
                />

                <FactorCard
                  label="Historical events"
                  value={prediction.factors.historicalRisk}
                />

                <FactorCard
                  label="Terrain susceptibility"
                  value={prediction.factors.terrainRisk}
                  unit="%"
                />

              </div>

              {prediction.explanation.length > 0 && (
                <ul className="mt-2 list-disc pl-4 text-xs text-command-muted">

                  {prediction.explanation.map(
                    (e, i) => (
                      <li key={i}>{e}</li>
                    )
                  )}

                </ul>
              )}

            </div>

            {/* =================================================
                FIVE DAY RISK OUTLOOK
            ================================================= */}

            {prediction.forecast.length > 0 && (
              <FiveDayOutlookChart
                data={prediction.forecast}
              />
            )}

            {/* =================================================
                RAINFALL TREND
            ================================================= */}

            {weather &&
              weather.dailyForecast.length > 0 && (
                <RainfallTrendChart
                  data={weather.dailyForecast}
                />
              )}

            {/* =================================================
                WEATHER SUMMARY
            ================================================= */}

            {weather && (
              <div className="grid grid-cols-3 gap-2 text-center text-xs">

                <div className="rounded border border-command-border bg-command-panel py-2">

                  <div className="text-command-muted">
                    Temp
                  </div>

                  <div className="font-semibold text-command-text">
                    {weather.temperature ?? "—"}°C
                  </div>

                </div>

                <div className="rounded border border-command-border bg-command-panel py-2">

                  <div className="text-command-muted">
                    Condition
                  </div>

                  <div className="font-semibold text-command-text">
                    {weather.weatherCondition ?? "—"}
                  </div>

                </div>

                <div className="rounded border border-command-border bg-command-panel py-2">

                  <div className="text-command-muted">
                    Rainfall 72h
                  </div>

                  <div className="font-semibold text-command-text">
                    {weather.rainfall72h}mm
                  </div>

                </div>

              </div>
            )}

            {/* =================================================
                DISCLAIMER
            ================================================= */}

            <p className="rounded border border-command-border bg-white/5 px-3 py-2 text-[11px] text-command-muted">

              Forecasts are probabilistic and intended to
              support official decision-making. They do not
              replace geological assessment or emergency
              authority instructions.

            </p>

          </div>
        )}

        {/* ===================================================
            HISTORICAL
        =================================================== */}

        {tab === "HISTORICAL" && (
          <HistoricalPanel
            location={location}
          />
        )}

        {/* ===================================================
            SIMULATION
        =================================================== */}

        {tab === "SIMULATION" && (
          <SimulationPanel
            location={location}
          />
        )}

        {/* ===================================================
            SHELTERS & ROUTES
        =================================================== */}

        {tab === "SHELTERS_ROUTES" && (
          <div className="flex flex-col gap-4">

            <EvacuationPanel
              location={location}
            />

            <div>

              <div className="mb-2 text-xs font-medium uppercase tracking-wide text-command-muted">
                Nearby Shelters
              </div>

              <ShelterList
                shelters={shelters}
              />

            </div>

          </div>
        )}

        {/* ===================================================
            ALERT
        =================================================== */}

        {tab === "ALERT" && (
          <AlertPanel
            location={location}
            prediction={prediction}
          />
        )}

      </div>

    </div>
  );
}