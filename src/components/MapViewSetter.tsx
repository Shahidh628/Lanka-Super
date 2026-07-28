"use client";
import { useEffect } from "react";
import { useMap } from "react-leaflet";

export default function MapViewSetter({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(position, 15);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position[0], position[1]]);
  return null;
}
