import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import { useEffect } from "react";
import { RankedRisk } from "../types";
import { riskColor, riskLabel } from "../utils/riskDisplay";

const NE_INDIA_CENTER: [number, number] = [25.8, 92.5];
const NE_INDIA_ZOOM = 6;

function FlyToSelected({ selected }: { selected?: RankedRisk }) {
  const map = useMap();
  useEffect(() => {
    if (selected) {
      map.flyTo([selected.latitude, selected.longitude], 9, { duration: 0.8 });
    }
  }, [selected, map]);
  return null;
}

export function RiskMap({
  results,
  selected,
  onSelect,
}: {
  results: RankedRisk[];
  selected?: RankedRisk;
  onSelect: (r: RankedRisk) => void;
}) {
  const tileUrl =
    import.meta.env.VITE_MAP_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

  return (
    <MapContainer
      center={NE_INDIA_CENTER}
      zoom={NE_INDIA_ZOOM}
      className="h-full w-full"
      style={{ background: "#0b0f14" }}
    >
      <TileLayer
        url={tileUrl}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <FlyToSelected selected={selected} />
      {results.map((r) => {
        const isSelected = selected?.locationId === r.locationId;
        const radius = isSelected ? 14 : 8 + r.riskScore / 20;
        return (
          <CircleMarker
            key={r.locationId}
            center={[r.latitude, r.longitude]}
            radius={radius}
            pathOptions={{
              color: riskColor(r.riskLevel),
              fillColor: riskColor(r.riskLevel),
              fillOpacity: isSelected ? 0.9 : 0.6,
              weight: isSelected ? 3 : 1.5,
            }}
            eventHandlers={{ click: () => onSelect(r) }}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-semibold">{r.city}, {r.state}</div>
                <div>{riskLabel(r.riskLevel)} — {r.riskScore}/100</div>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
