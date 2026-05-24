"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const MapContainer = dynamic(() => import("react-leaflet").then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then(m => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then(m => m.Marker), { ssr: false });
const Popup = dynamic(() => import("react-leaflet").then(m => m.Popup), { ssr: false });
const Polyline = dynamic(() => import("react-leaflet").then(m => m.Polyline), { ssr: false });

type Props = {
  orderId: string;
  customerLat: number;
  customerLng: number;
};

export default function TrackingMap({ orderId, customerLat, customerLng }: Props) {
  const [partnerPos, setPartnerPos] = useState<[number, number] | null>(null);
  const [icons, setIcons] = useState<{ customer: unknown; partner: unknown } | null>(null);

  useEffect(() => {
    import("leaflet").then((L) => {
      const customer = L.divIcon({
        html: '<div style="background:#10b981;width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center"><span style="transform:rotate(45deg);color:white;font-size:14px;font-weight:bold">ðŸ </span></div>',
        className: "", iconSize: [32, 32], iconAnchor: [16, 32],
      });
      const partner = L.divIcon({
        html: '<div style="background:#3b82f6;width:32px;height:32px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center"><span style="font-size:16px">ðŸ›µ</span></div>',
        className: "", iconSize: [32, 32], iconAnchor: [16, 16],
      });
      setIcons({ customer, partner });
    });
  }, []);

  useEffect(() => {
    async function fetchLocation() {
      const res = await fetch(`/api/orders/${orderId}/location`);
      if (res.ok) {
        const data = await res.json();
        if (data.lat && data.lng) setPartnerPos([data.lat, data.lng]);
      }
    }
    fetchLocation();
    const interval = setInterval(fetchLocation, 5000);
    return () => clearInterval(interval);
  }, [orderId]);

  const center: [number, number] = partnerPos
    ? [(partnerPos[0] + customerLat) / 2, (partnerPos[1] + customerLng) / 2]
    : [customerLat, customerLng];

  return (
    <div className="h-80 rounded-xl overflow-hidden border">
      <MapContainer center={center} zoom={13} style={{ height: "100%", width: "100%" }}>
        <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {icons && (
          <>
            <Marker position={[customerLat, customerLng]} icon={icons.customer as never}>
              <Popup>Your delivery address</Popup>
            </Marker>
            {partnerPos && (
              <Marker position={partnerPos} icon={icons.partner as never}>
                <Popup>Delivery partner</Popup>
              </Marker>
            )}
            {partnerPos && (
              <Polyline positions={[partnerPos, [customerLat, customerLng]]} color="#10b981" weight={3} dashArray="6 8" />
            )}
          </>
        )}
      </MapContainer>
    </div>
  );
}