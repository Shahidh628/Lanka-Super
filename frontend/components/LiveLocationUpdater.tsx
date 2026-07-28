"use client";
import { useEffect, useState } from "react";

export default function LiveLocationUpdater({ orderId, active }: { orderId: string; active: boolean }) {
  const [status, setStatus] = useState<string>("idle");

  useEffect(() => {
    if (!active) { setStatus("idle"); return; }
    if (!navigator.geolocation) { setStatus("no geolocation"); return; }

    setStatus("starting...");
    const send = (lat: number, lng: number) => {
      fetch(`/api/delivery/orders/${orderId}/location`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat, lng }),
      });
    };

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        send(pos.coords.latitude, pos.coords.longitude);
        setStatus(`active (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
      },
      (err) => setStatus("error: " + err.message),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );

    return () => navigator.geolocation.clearWatch(id);
  }, [active, orderId]);

  return (
    <div className={`text-xs ${active ? "text-green-700" : "text-gray-500"}`}>
      Location sharing: {status}
    </div>
  );
}