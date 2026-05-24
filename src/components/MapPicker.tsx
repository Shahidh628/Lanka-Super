"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const MapContainer = dynamic(() => import("react-leaflet").then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then(m => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then(m => m.Marker), { ssr: false });
const useMapEvents = dynamic(() => import("react-leaflet").then(m => m.useMapEvents as never), { ssr: false }) as never;

// Default: Negombo, Sri Lanka (from your location)
const DEFAULT_CENTER: [number, number] = [7.2086, 79.8358];

function ClickPicker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  const ReactLeaflet = require("react-leaflet");
  ReactLeaflet.useMapEvents({
    click(e: { latlng: { lat: number; lng: number } }) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function MapPicker({ onChange }: { onChange: (lat: number, lng: number) => void }) {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [icon, setIcon] = useState<unknown>(null);

  useEffect(() => {
    import("leaflet").then((L) => {
      const i = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41], iconAnchor: [12, 41],
      });
      setIcon(i);
    });
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const p: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          setPosition(p);
          onChange(p[0], p[1]);
        },
        () => {}
      );
    }
  }, []);

  function handlePick(lat: number, lng: number) {
    setPosition([lat, lng]);
    onChange(lat, lng);
  }

  return (
    <div className="space-y-2">
      <div className="h-72 rounded-xl overflow-hidden border">
        <MapContainer center={position ?? DEFAULT_CENTER} zoom={13} style={{ height: "100%", width: "100%" }}>
          <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {position && icon && <Marker position={position} icon={icon as never} />}
          <ClickPicker onPick={handlePick} />
        </MapContainer>
      </div>
      <p className="text-xs text-gray-500">
        Click on the map to pin your exact delivery location
        {position && ` Â· ${position[0].toFixed(5)}, ${position[1].toFixed(5)}`}
      </p>
    </div>
  );
}