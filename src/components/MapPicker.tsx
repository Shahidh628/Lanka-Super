"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Icon } from "leaflet";

const MapContainer = dynamic(() => import("react-leaflet").then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then(m => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then(m => m.Marker), { ssr: false });
const ClickPicker = dynamic(() => import("./MapClickHandler"), { ssr: false });
const MapViewSetter = dynamic(() => import("./MapViewSetter"), { ssr: false });
const Circle = dynamic(() => import("react-leaflet").then(m => m.Circle), { ssr: false });

// Shop location: Nawalapitiya, Sri Lanka
const SHOP_CENTER: [number, number] = [7.0553, 80.5342];
const DEFAULT_CENTER: [number, number] = SHOP_CENTER;

const MAX_DELIVERY_KM = 30;

// Panning is allowed a bit past the true delivery circle (0.27deg is roughly the box that
// contains a 30km circle) purely so the map doesn't feel claustrophobic near the edges - this is
// just how far the view can scroll, NOT the actual delivery-area rule. The real 30km limit is
// enforced as a true circle in handlePick/confirmSuggestedPosition below (see MAX_DELIVERY_KM),
// since a square boundary would let someone pick a spot up to ~42km away near a corner while
// still claiming to be "within 30km" - the circle drawn on the map (see the <Circle> element)
// is what customers should actually go by.
const RADIUS_DEG = 0.27;
const MAP_BOUNDS: [[number, number], [number, number]] = [
  [SHOP_CENTER[0] - RADIUS_DEG, SHOP_CENTER[1] - RADIUS_DEG],
  [SHOP_CENTER[0] + RADIUS_DEG, SHOP_CENTER[1] + RADIUS_DEG],
];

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

// Reverse-geocodes a confirmed pin back into an address line + city, so the customer
// doesn't have to type an address at all if they just confirm their detected location
// (mirrors how ride-hailing apps like PickMe pre-fill the pickup point from GPS).
async function reverseGeocode(lat: number, lng: number): Promise<{ addressLine: string; city: string } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`,
      { headers: { "Accept-Language": "en" } }
    );
    const data = await res.json();
    const a = data?.address;
    if (!a) return null;
    const addressLine = [a.house_number, a.road].filter(Boolean).join(" ") || a.neighbourhood || a.suburb || "";
    const city = a.city || a.town || a.village || a.suburb || a.county || "";
    if (!addressLine && !city) return null;
    return { addressLine, city };
  } catch {
    return null;
  }
}

export default function MapPicker({
  onChange,
  externalPosition,
  onAddressFound,
}: {
  onChange: (lat: number, lng: number) => void;
  externalPosition?: [number, number] | null;
  onAddressFound?: (addressLine: string, city: string) => void;
}) {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [icon, setIcon] = useState<Icon | null>(null);
  const [locationUnavailable, setLocationUnavailable] = useState(false);
  const [outOfRange, setOutOfRange] = useState(false);
  const onChangeRef = useRef(onChange);
  const onAddressFoundRef = useRef(onAddressFound);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onAddressFoundRef.current = onAddressFound;
  }, [onAddressFound]);

  // When parent successfully geocodes the typed address, that counts as a confirmed
  // location on its own — move the pin there and report it immediately. Still has to pass
  // the same 30km check as a map click/GPS pin, since a typed address can geocode anywhere.
  useEffect(() => {
    if (externalPosition) {
      setPosition(externalPosition);
      if (haversineKm(SHOP_CENTER[0], SHOP_CENTER[1], externalPosition[0], externalPosition[1]) > MAX_DELIVERY_KM) {
        setOutOfRange(true);
        setConfirmed(false);
        return;
      }
      setOutOfRange(false);
      setConfirmed(true);
      onChangeRef.current(externalPosition[0], externalPosition[1]);
    }
  }, [externalPosition]);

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
    // Browsers only allow the Geolocation API on a "secure context" — HTTPS, or localhost.
    // Testing over a LAN IP on a phone (e.g. http://192.168.x.x:3000) is neither, so GPS is
    // silently blocked there; surface that instead of just failing with no explanation.
    if (typeof window !== "undefined" && window.isSecureContext === false) {
      setLocationUnavailable(true);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const p: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          // GPS is only a starting suggestion, not a confirmed delivery location — it shows a
          // pin so the customer can see/adjust it, but we do NOT report it to the form until
          // they explicitly confirm it (by clicking the map or the confirm button below).
          // Otherwise an order could go out with a real coordinate even though the customer
          // never actually pinned or confirmed anything.
          setPosition(prev => prev ?? p);
        },
        () => setLocationUnavailable(true)
      );
    } else {
      setLocationUnavailable(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handlePick(lat: number, lng: number) {
    setPosition([lat, lng]);
    // A square pannable box lets someone click near a corner where the straight-line distance
    // is actually beyond 30km even though it's inside the box - so the real distance is checked
    // here, against the true circle, rather than trusting the box shape to have already limited it.
    if (haversineKm(SHOP_CENTER[0], SHOP_CENTER[1], lat, lng) > MAX_DELIVERY_KM) {
      setOutOfRange(true);
      setConfirmed(false);
      return;
    }
    setOutOfRange(false);
    setConfirmed(true);
    onChange(lat, lng);
    reverseGeocode(lat, lng).then((addr) => {
      if (addr) onAddressFoundRef.current?.(addr.addressLine, addr.city);
    });
  }

  function confirmSuggestedPosition() {
    if (!position) return;
    if (haversineKm(SHOP_CENTER[0], SHOP_CENTER[1], position[0], position[1]) > MAX_DELIVERY_KM) {
      setOutOfRange(true);
      return;
    }
    setOutOfRange(false);
    setConfirmed(true);
    onChange(position[0], position[1]);
    reverseGeocode(position[0], position[1]).then((addr) => {
      if (addr) onAddressFoundRef.current?.(addr.addressLine, addr.city);
    });
  }

  return (
    <div className="space-y-2">
      <div className="h-72 rounded-xl overflow-hidden border">
        <MapContainer
          center={position ?? DEFAULT_CENTER}
          zoom={13}
          minZoom={11}
          maxBounds={MAP_BOUNDS}
          maxBoundsViscosity={1.0}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {/* The true 30km delivery boundary - a real circle, unlike the square pan limit above. */}
          <Circle
            center={SHOP_CENTER}
            radius={MAX_DELIVERY_KM * 1000}
            pathOptions={{ color: "#059669", weight: 1.5, fillColor: "#059669", fillOpacity: 0.06 }}
          />
          {position && icon && <Marker position={position} icon={icon} />}
          {position && <MapViewSetter position={position} />}
          <ClickPicker onPick={handlePick} />
        </MapContainer>
      </div>
      {position && !confirmed && !outOfRange && (
        <button
          type="button"
          onClick={confirmSuggestedPosition}
          className="w-full text-sm font-medium bg-amber-50 border border-amber-300 text-amber-800 rounded-lg py-2 hover:bg-amber-100"
        >
          Confirm this is my delivery location
        </button>
      )}
      {outOfRange && (
        <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          That spot is outside our 30 km delivery area (shown by the shaded circle) — please pick a
          location closer to the shop.
        </p>
      )}
      <p className="text-xs text-gray-500">
        {confirmed
          ? `Location confirmed · You can still click the map to adjust`
          : position
          ? `This is your device's approximate location — confirm it above, or click the map to set the exact spot`
          : locationUnavailable
          ? `Couldn't detect your location automatically (this needs a secure https:// connection, or permission may be blocked) — tap the map above to pin it manually`
          : `Start typing your address above or click the map to pin your location`}
        {" · "}Delivery available within 30 km of our shop
      </p>
    </div>
  );
}