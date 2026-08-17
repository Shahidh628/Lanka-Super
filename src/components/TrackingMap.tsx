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

// Average city/town delivery speed assumption used for the ETA estimate when a real
// road route isn't available yet (accounts for traffic, stops, and turns - not a
// straight-line driving speed).
const ASSUMED_AVG_SPEED_KMH = 22;

// Only re-fetch the road route once the rider has actually moved a meaningful amount -
// avoids hammering the public OSRM demo server every 5s poll while they're stationary.
const REROUTE_THRESHOLD_KM = 0.08;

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

// Fetches an actual road-following route from the free OSRM public demo server
// (no API key required) instead of a straight line between two points.
async function fetchRoadRoute(
  fromLat: number, fromLng: number, toLat: number, toLng: number
): Promise<{ coords: [number, number][]; distanceKm: number; durationMin: number } | null> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) return null;
    const coords: [number, number][] = route.geometry.coordinates.map(
      ([lng, lat]: [number, number]) => [lat, lng]
    );
    return {
      coords,
      distanceKm: route.distance / 1000,
      durationMin: route.duration / 60,
    };
  } catch {
    return null;
  }
}

export default function TrackingMap({ orderId, customerLat, customerLng }: Props) {
  const [partnerPos, setPartnerPos] = useState<[number, number] | null>(null);
  const [icons, setIcons] = useState<{ customer: unknown; partner: unknown } | null>(null);
  const [etaMinutes, setEtaMinutes] = useState<number | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [routeCoords, setRouteCoords] = useState<[number, number][] | null>(null);
  const notifiedRef = useRef<{ fiveMin: boolean; arrived: boolean }>({ fiveMin: false, arrived: false });
  const lastRoutedPosRef = useRef<[number, number] | null>(null);
  const hasRouteRef = useRef(false);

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

          // Straight-line distance as an immediate, always-available fallback -
          // gets replaced by the real road-route figures below once OSRM responds.
          const straightLine = haversineKm(data.lat, data.lng, customerLat, customerLng);
          const fallbackMinutes = Math.max(1, Math.round((straightLine / ASSUMED_AVG_SPEED_KMH) * 60));
          if (!hasRouteRef.current) {
            setDistanceKm(straightLine);
            setEtaMinutes(straightLine < 0.15 ? 0 : fallbackMinutes);
          }

          if (straightLine < 0.15 && !notifiedRef.current.arrived) {
            notifiedRef.current.arrived = true;
            toast.success("Your delivery partner has arrived!");
          } else if (!notifiedRef.current.fiveMin && fallbackMinutes <= 5 && straightLine >= 0.15) {
            notifiedRef.current.fiveMin = true;
            toast("Your order is about 5 minutes away");
          }
        }
      }
    }
    fetchLocation();
    const interval = setInterval(fetchLocation, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, customerLat, customerLng]);

  // Fetch (and periodically refresh) the real road route between the rider and the
  // customer, drawing an actual road-following line instead of a straight one.
  useEffect(() => {
    if (!partnerPos) return;

    const last = lastRoutedPosRef.current;
    const movedEnough = !last || haversineKm(last[0], last[1], partnerPos[0], partnerPos[1]) >= REROUTE_THRESHOLD_KM;
    if (!movedEnough) return;

    let cancelled = false;
    lastRoutedPosRef.current = partnerPos;

    fetchRoadRoute(partnerPos[0], partnerPos[1], customerLat, customerLng).then((route) => {
      if (cancelled || !route) return;
      hasRouteRef.current = true;
      setRouteCoords(route.coords);
      setDistanceKm(route.distanceKm);
      const minutes = Math.max(1, Math.round(route.durationMin));
      setEtaMinutes(route.distanceKm < 0.15 ? 0 : minutes);
    });

    return () => { cancelled = true; };
  }, [partnerPos, customerLat, customerLng]);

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
              <p className="text-xs text-emerald-600">
                {distanceKm.toFixed(1)} km away{routeCoords ? " by road" : ""}
              </p>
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
              {partnerPos && routeCoords && (
                <Polyline positions={routeCoords} color="#10b981" weight={4} />
              )}
              {partnerPos && !routeCoords && (
                <Polyline positions={[partnerPos, [customerLat, customerLng]]} color="#10b981" weight={3} dashArray="6 8" />
              )}
            </>
          )}
        </MapContainer>
      </div>
    </div>
  );
}
