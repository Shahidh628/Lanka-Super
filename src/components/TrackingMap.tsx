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
  vehicleType?: string | null;
};

// Picks a marker emoji matching the delivery partner's actual vehicle (set by admin when the
// partner account was created) instead of a generic dot, so the map reads at a glance.
function vehicleEmoji(vehicleType?: string | null): string {
  const v = (vehicleType || "").toLowerCase();
  if (v.includes("bicycle") || v.includes("cycle")) return "\u{1F6B2}"; // bicycle
  if (v.includes("three") || v.includes("tuk") || v.includes("wheeler")) return "\u{1F6FA}"; // auto rickshaw
  if (v.includes("van") || v.includes("car")) return "\u{1F690}"; // minibus/van
  if (v.includes("bike") || v.includes("motor")) return "\u{1F3CD}\u{FE0F}"; // motorbike
  return "\u{1F6F5}"; // generic scooter fallback
}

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

// Fetches an actual road-following route from the free OSRM public demo server (no API key
// required) instead of a straight line between two points. This is a shared, unauthenticated
// demo server - it occasionally times out or errors under load even when the route itself is
// fine, so a single failed attempt retries a couple of times (with a short pause) before this
// gives up and the caller falls back to a straight line. This meaningfully cuts down how often
// customers/riders see the straight-line fallback for what's usually just a transient blip.
async function fetchRoadRoute(
  fromLat: number, fromLng: number, toLat: number, toLng: number, attemptsLeft = 3
): Promise<{ coords: [number, number][]; distanceKm: number; durationMin: number } | null> {
  const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
  for (let attempt = 1; attempt <= attemptsLeft; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`OSRM responded ${res.status}`);
      const data = await res.json();
      const route = data?.routes?.[0];
      if (!route?.geometry?.coordinates?.length) throw new Error("OSRM returned no route");
      const coords: [number, number][] = route.geometry.coordinates.map(
        ([lng, lat]: [number, number]) => [lat, lng]
      );
      return {
        coords,
        distanceKm: route.distance / 1000,
        durationMin: route.duration / 60,
      };
    } catch (err) {
      if (attempt === attemptsLeft) {
        console.error("OSRM route fetch failed after retries:", err);
        return null;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  return null;
}

export default function TrackingMap({ orderId, customerLat, customerLng, vehicleType }: Props) {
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
      // The customer's own address stays a classic teardrop "place" pin - that's the
      // correct shape for a fixed location. The delivery partner is a moving vehicle, not
      // a place, so it gets a round badge instead of a pin - at a glance the teardrop shape
      // reads as "location" regardless of what's tucked inside it, which is why a small
      // emoji inside a teardrop was easy to miss/mistake for a generic map pin.
      const placePin = (color: string) =>
        `<div style="position:relative;width:30px;height:40px;">
          <svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg">
            <path d="M15 0C6.7 0 0 6.7 0 15c0 10.5 15 25 15 25s15-14.5 15-25C30 6.7 23.3 0 15 0z" fill="${color}"/>
            <circle cx="15" cy="15" r="9" fill="white"/>
          </svg>
        </div>`;
      const vehicleBadge = (color: string, emoji: string) =>
        `<div style="width:34px;height:34px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1;">
          ${emoji}
        </div>`;
      const customer = L.divIcon({
        html: placePin("#059669"),
        className: "", iconSize: [30, 40], iconAnchor: [15, 40],
      });
      const partner = L.divIcon({
        html: vehicleBadge("#2563eb", vehicleEmoji(vehicleType)),
        className: "", iconSize: [34, 34], iconAnchor: [17, 17],
      });
      setIcons({ customer, partner });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleType]);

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
