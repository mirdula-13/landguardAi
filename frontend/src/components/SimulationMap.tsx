import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Circle,
  CircleMarker,
  Popup,
  Polyline,
} from "react-leaflet";
import { LocationDoc } from "../types";

interface SimulationMapProps {
  location: LocationDoc;
  severity: number;
  scenario: "NORMAL" | "HEAVY" | "EXTREME";
  playing: boolean;
}

export function SimulationMap({
  location,
  severity,
  scenario,
  playing,
}: SimulationMapProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing) return;

    setProgress(0);

    const start = Date.now();
    const duration = 6000;

    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const value = Math.min(elapsed / duration, 1);

      setProgress(value);

      if (value >= 1) {
        clearInterval(timer);
      }
    }, 50);

    return () => clearInterval(timer);
  }, [playing, scenario]);

  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);

  const maxRadius =
    scenario === "NORMAL"
      ? 2500
      : scenario === "HEAVY"
        ? 6000
        : 10000;

  const radius = Math.max(300, maxRadius * progress);

  const currentSeverity = Math.round(severity * progress);

  const impactColor =
    currentSeverity >= 70
      ? "#ef4444"
      : currentSeverity >= 50
        ? "#f97316"
        : currentSeverity >= 25
          ? "#eab308"
          : "#22c55e";

  const roadVisible = progress > 0.55;
  const shelterVisible = progress > 0.72;
  const criticalVisible = progress > 0.85;

  const road1: [number, number][] = [
    [latitude - 0.025, longitude - 0.055],
    [latitude - 0.01, longitude - 0.02],
    [latitude, longitude],
    [latitude + 0.025, longitude + 0.045],
  ];

  const road2: [number, number][] = [
    [latitude + 0.045, longitude - 0.035],
    [latitude + 0.02, longitude - 0.01],
    [latitude, longitude],
    [latitude - 0.03, longitude + 0.04],
  ];

  return (
    <div className="relative h-72 overflow-hidden rounded border border-command-border">
      <MapContainer
        center={[latitude, longitude]}
        zoom={11}
        className="h-full w-full"
        style={{ background: "#0b0f14" }}
        zoomControl={false}
        dragging={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        touchZoom={false}
      >
        <TileLayer
          url={
            import.meta.env.VITE_MAP_TILE_URL ||
            "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          }
          attribution="&copy; OpenStreetMap contributors"
        />

        {/* Expanding simulation impact zone */}
        {progress > 0 && (
          <Circle
            center={[latitude, longitude]}
            radius={radius}
            pathOptions={{
              color: impactColor,
              fillColor: impactColor,
              fillOpacity: 0.18 + progress * 0.12,
              weight: 3,
              dashArray: "8 6",
            }}
          />
        )}

        {/* Outer warning ring */}
        {progress > 0.35 && (
          <Circle
            center={[latitude, longitude]}
            radius={radius * 0.65}
            pathOptions={{
              color: impactColor,
              fillOpacity: 0,
              weight: 2,
              dashArray: "4 8",
            }}
          />
        )}

        {/* Simulated affected roads */}
        {roadVisible && (
          <>
            <Polyline
              positions={road1}
              pathOptions={{
                color: "#ef4444",
                weight: 6,
                opacity: Math.min(1, (progress - 0.55) * 4),
              }}
            />

            <Polyline
              positions={road2}
              pathOptions={{
                color: "#f97316",
                weight: 5,
                opacity: Math.min(1, (progress - 0.55) * 4),
              }}
            />
          </>
        )}

        {/* Location centre */}
        <CircleMarker
          center={[latitude, longitude]}
          radius={8}
          pathOptions={{
            color: "#ffffff",
            fillColor: impactColor,
            fillOpacity: 1,
            weight: 3,
          }}
        >
          <Popup>
            <div className="text-xs">
              <strong>{location.city}</strong>
              <br />
              Simulation severity: {currentSeverity}/100
            </div>
          </Popup>
        </CircleMarker>

        {/* Simulated shelter points */}
        {shelterVisible && (
          <>
            <CircleMarker
              center={[latitude + 0.025, longitude + 0.035]}
              radius={6}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#22c55e",
                fillOpacity: 1,
                weight: 2,
              }}
            />

            <CircleMarker
              center={[latitude - 0.035, longitude - 0.025]}
              radius={6}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#22c55e",
                fillOpacity: 1,
                weight: 2,
              }}
            />
          </>
        )}

        {/* Critical center */}
        {criticalVisible && (
          <Circle
            center={[latitude, longitude]}
            radius={700}
            pathOptions={{
              color: "#ef4444",
              fillColor: "#ef4444",
              fillOpacity: 0.3,
              weight: 2,
            }}
          />
        )}
      </MapContainer>

      {/* Simulation overlay */}
      <div className="pointer-events-none absolute left-3 top-3 z-[1000] rounded border border-white/10 bg-black/75 px-3 py-2 backdrop-blur">
        <div className="text-[10px] font-semibold uppercase tracking-widest text-white/60">
          Live Simulation
        </div>

        <div className="mt-1 text-sm font-bold text-white">
          {scenario} RAINFALL
        </div>

        <div className="mt-1 text-[11px] text-white/70">
          Impact radius: {(radius / 1000).toFixed(1)} km
        </div>
      </div>

      {/* Progress bar */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[1000]">
        <div className="mb-1 flex justify-between text-[10px] font-medium text-white">
          <span>SCENARIO PROGRESSION</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-black/70">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${progress * 100}%`,
              backgroundColor: impactColor,
            }}
          />
        </div>
      </div>

      {/* Status */}
      <div className="pointer-events-none absolute right-3 top-3 z-[1000]">
        <div
          className="rounded px-2 py-1 text-[10px] font-bold text-white shadow"
          style={{ backgroundColor: impactColor }}
        >
          {progress >= 0.85
            ? "CRITICAL IMPACT"
            : progress >= 0.55
              ? "IMPACT EXPANDING"
              : progress > 0
                ? "ANALYZING"
                : "READY"}
        </div>
      </div>
    </div>
  );
}