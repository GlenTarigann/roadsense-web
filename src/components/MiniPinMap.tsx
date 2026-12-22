"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface MiniPinMapProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}

function isValidCoord(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export default function MiniPinMap({ lat, lng, onChange }: MiniPinMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const initLat = isValidCoord(lat, lng) ? lat : -6.97305;
    const initLng = isValidCoord(lat, lng) ? lng : 107.63038;

    const map = L.map(el, {
      center: [initLat, initLng],
      zoom: 15,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    const marker = L.circleMarker([initLat, initLng], {
      radius: 9,
      fillColor: "#DC2626",
      color: "#FFFFFF",
      weight: 3,
      fillOpacity: 0.95,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      if (!isValidCoord(nextLat, nextLng)) return;
      marker.setLatLng([nextLat, nextLng]);
      onChange(nextLat, nextLng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    // Pastikan peta tidak pernah kosong/terpotong saat berpindah tab atau rotasi layar HP
    const timer = window.setTimeout(() => map.invalidateSize(), 150);
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => map.invalidateSize())
        : null;
    observer?.observe(el);

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current && isValidCoord(lat, lng)) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.panTo([lat, lng], { animate: true });
    }
  }, [lat, lng]);

  return (
    <div
      ref={containerRef}
      aria-label="Peta mini pilih titik lokasi"
      className="h-44 w-full rounded-[8px] border border-[#0D87B3] overflow-hidden z-0 touch-pan-y"
    />
  );
}
