"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";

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

// Average city/town delivery speed assumption used for the ETA estimate
// (accounts for traffic, stops, and turns - not a straight-line driving speed).
const ASSUMED_AVG_SPEED_KMH = 22;

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export default function TrackingMap({ orderId, customerLat, customerLng }: Props) {
  const [partnerPos, setPartnerPos] = useState<[number, number] | null>(null);
  const [icons, setIcons] = useState<{ customer: unknown; partner: unknown } | null>(null);
  const [etaMinutes, setEtaMinutes] = useState<number | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const notifiedRef = useRef<{ fiveMin: boolean; arrived: boolean }>({ fiveMin: false, arrived: false });

  useEffect(() => {
    import("leaflet").then((L) => {
      const pin = (color: string) =>
        `<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg">
          <path d="M15 0C6.7 0 0 6.7 0 15c0 10.5 15 25 15 25s15-14.5 15-25C30 6.7 23.3 0 15 0z" fill="${color}"/>
          <circle cx="15" cy="15" r="6" fill="white"/>
        </svg>`;
      const customer = L.divIcon({
        html: pin("#059669"),
        className: "", iconSize: [30, 40], iconAnchor: [15, 40],
      });
      const partner = L.divIcon({
        html: pin("#2563eb"),
        className: "", iconSize: [30, 40], iconAnchor: [15, 40],
      });
      setIcons({ customer, partner });
    });
  }, []);

  useEffect(() => {
    async function fetchLocation() {
      const res = await fetch(`/api/orders/${orderId}/location`);
      if (res.ok) {
        const data = await res.json();
        if (data.lat && data.lng) {
          setPartnerPos([data.lat, data.lng]);

          const distance = haversineKm(data.lat, data.lng, customerLat, customerLng);
          setDistanceKm(distance);
          const minutes = Math.max(1, Math.round((distance / ASSUMED_AVG_SPEED_KMH) * 60));
          setEtaMinutes(distance < 0.15 ? 0 : minutes);

          if (distance < 0.15 && !notifiedRef.current.arrived) {
            notifiedRef.current.arrived = true;
            toast.success("Your delivery partner has arrived!");
          } else if (minutes <= 5 && distance >= 0.15 && !notifiedRef.current.fiveMin) {
            notifiedRef.current.fiveMin = true;
            toast("Your order is about 5 minutes away");
          }
        }
      }
    }
    fetchLocation();
    const interval = setInterval(fetchLocation, 5000);
    return () => clearInterval(interval);
  }, [orderId, customerLat, customerLng]);

  const center: [number, number] = partnerPos
    ? [(partnerPos[0] + customerLat) / 2, (partnerPos[1] + customerLng) / 2]
    : [customerLat, customerLng];

  return (
    <div>
      {etaMinutes !== null && (
        <div className="mb-3 flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5">
          <div>
            <p className="text-sm font-semibold text-emerald-800">
              {etaMinutes === 0 ? "Arriving now" : `Arriving in about ${etaMinutes} min`}
            </p>
            {distanceKm !== null && (
              <p className="text-xs text-emerald-600">{distanceKm.toFixed(1)} km away</p>
            )}
          </div>
        </div>
      )}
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
    </div>
  );
}
