"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { IslamicLocation } from "@/lib/data/islamic-locations";
import { getMapCoordinates } from "@/lib/data/islamic-locations";

/** Leaflet default marker images break under Next/Webpack; use CDN assets. */
function fixLeafletIcons() {
  if (typeof window === "undefined") return;
  const proto = L.Icon.Default.prototype as unknown as { _getIconUrl?: string };
  delete proto._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  });
}

function MapFlyTo({
  selectedId,
  locations,
}: {
  selectedId: string | null;
  locations: IslamicLocation[];
}) {
  const map = useMap();
  useEffect(() => {
    if (!selectedId) return;
    const loc = locations.find((l) => l.id === selectedId);
    if (!loc) return;
    const [lat, lng] = getMapCoordinates(loc);
    map.flyTo([lat, lng], 11, { duration: 0.85 });
  }, [selectedId, locations, map]);
  return null;
}

export interface IslamicMapLeafletProps {
  locations: IslamicLocation[];
  selectedId: string | null;
  onSelect: (loc: IslamicLocation) => void;
  className?: string;
}

const DEFAULT_CENTER: [number, number] = [24.5, 42];
const DEFAULT_ZOOM = 6;

export function IslamicMapLeaflet({
  locations,
  selectedId,
  onSelect,
  className,
}: IslamicMapLeafletProps) {
  useEffect(() => {
    fixLeafletIcons();
  }, []);

  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      className={className ?? "h-full w-full min-h-[min(360px,55dvh)] z-0 rounded-xl sm:min-h-[400px]"}
      scrollWheelZoom
      style={{ flex: 1 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {locations.map((loc) => {
        const [lat, lng] = getMapCoordinates(loc);
        const selected = selectedId === loc.id;
        return (
          <CircleMarker
            key={loc.id}
            center={[lat, lng]}
            radius={selected ? 14 : 9}
            pathOptions={{
              color: selected ? "#15803d" : "#64748b",
              fillColor: selected ? "#22c55e" : "#94a3b8",
              fillOpacity: 0.92,
              weight: selected ? 3 : 2,
            }}
            eventHandlers={{
              click: () => onSelect(loc),
            }}
          >
            <Popup>
              <span className="font-medium">{loc.name}</span>
              {loc.description && (
                <span className="text-muted-foreground text-sm block mt-0.5">{loc.description}</span>
              )}
            </Popup>
          </CircleMarker>
        );
      })}
      <MapFlyTo selectedId={selectedId} locations={locations} />
    </MapContainer>
  );
}
