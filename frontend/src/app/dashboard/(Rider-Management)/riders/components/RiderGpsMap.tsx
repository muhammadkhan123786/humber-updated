"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Radio } from "lucide-react";
import useGoogleMapLoad from "@/hooks/useGoogleMapLoad";
import { RiderMgmtSummary } from "../types/riderMgmt";
import { RIDER_CARD, RIDER_H3, RIDER_SUB } from "./riderUi";

interface RiderGpsMapProps {
  summary?: RiderMgmtSummary | null;
  loading?: boolean;
}

const HULL_CENTER = { lat: 53.7676, lng: -0.3274 };

const PIN_HEX: Record<string, string> = {
  "On Delivery": "#7C3AED",
  Returning: "#0EA5E9",
  "Delay Risk": "#F59E0B",
  "Route Deviation": "#F43F5E",
};

const LEGEND = [
  { label: "On Delivery", color: "bg-violet-500" },
  { label: "Returning", color: "bg-sky-500" },
  { label: "Delay Risk", color: "bg-amber-500" },
  { label: "Stale / offline GPS", color: "bg-slate-400" },
];

export function RiderGpsMap({ summary, loading }: RiderGpsMapProps) {
  const mapsReady = useGoogleMapLoad();
  const mapNodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const [mapError, setMapError] = useState<string | null>(null);

  const pins = useMemo(
    () =>
      (summary?.trackingPins ?? []).filter(
        (p) =>
          typeof p.latitude === "number" &&
          typeof p.longitude === "number" &&
          Number.isFinite(p.latitude) &&
          Number.isFinite(p.longitude),
      ),
    [summary?.trackingPins],
  );
  const liveCount = pins.filter((p) => p.isLive).length;
  const onDelivery =
    summary?.statusCounts?.find((s) => s.status === "On Delivery")?.count ?? 0;

  useEffect(() => {
    if (!mapsReady) return;
    if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY) {
      setMapError("NEXT_PUBLIC_GOOGLE_MAPS_KEY missing in frontend .env.local");
      return;
    }
    const g = window.google;
    const MapCtor = g?.maps?.Map as unknown;
    if (typeof MapCtor !== "function" || !mapNodeRef.current) {
      setMapError("Google Maps failed to initialize — refresh the page");
      return;
    }

    if (!mapRef.current) {
      mapRef.current = new g.maps.Map(mapNodeRef.current, {
        center: HULL_CENTER,
        zoom: 12,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: true,
        clickableIcons: false,
        gestureHandling: "cooperative",
      });
    }
    setMapError(null);
  }, [mapsReady]);

  useEffect(() => {
    const map = mapRef.current;
    const g = window.google;
    const MarkerCtor = g?.maps?.Marker as unknown;
    if (!map || !g?.maps || !mapsReady || typeof MarkerCtor !== "function") {
      return;
    }

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    for (const pin of pins) {
      const fill = pin.isLive
        ? PIN_HEX[pin.pinStatus] || PIN_HEX["On Delivery"]
        : "#94A3B8";
      const marker = new g.maps.Marker({
        map,
        position: { lat: pin.latitude, lng: pin.longitude },
        title: `${pin.riderAutoId} · ${pin.name} · ${pin.pinStatus}${
          pin.isLive ? " · live" : " · last known"
        }`,
        label: {
          text: pin.riderAutoId.replace(/^RDR-?/i, "").slice(-3),
          color: "#fff",
          fontSize: "10px",
          fontWeight: "700",
        },
        icon: {
          path: g.maps.SymbolPath.CIRCLE,
          scale: 12,
          fillColor: fill,
          fillOpacity: 1,
          strokeColor: "#fff",
          strokeWeight: 2,
        },
      });
      markersRef.current.push(marker);
    }

    if (pins.length === 1) {
      map.panTo({ lat: pins[0].latitude, lng: pins[0].longitude });
      map.setZoom(14);
    } else if (pins.length > 1) {
      const bounds = new g.maps.LatLngBounds();
      pins.forEach((p) =>
        bounds.extend({ lat: p.latitude, lng: p.longitude }),
      );
      map.fitBounds(bounds, 48);
    } else {
      map.panTo(HULL_CENTER);
      map.setZoom(12);
    }
  }, [pins, mapsReady]);

  return (
    <div className={`flex h-full flex-col ${RIDER_CARD}`}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h3 className={RIDER_H3}>Real-Time GPRS Tracking</h3>
          <p className={RIDER_SUB}>
            Live GPS from logged-in riders · last known when offline
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="rounded-full bg-[#FCE7F3] px-2.5 py-1 text-[11px] font-bold text-[#DB2777]">
            {loading ? "…" : `${onDelivery} on delivery`}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
            <Radio className="h-3 w-3" />
            {liveCount} live pin{liveCount === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-xl border border-[#E9E4F7] bg-slate-100">
        <div className="absolute top-3 left-3 z-10 rounded-lg bg-white/95 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 shadow-sm">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3 text-[#DB2777]" />
            Hull / Humber Area
          </span>
        </div>

        {mapError ? (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-rose-600">
            {mapError}
          </div>
        ) : (
          <div ref={mapNodeRef} className="absolute inset-0 h-full w-full" />
        )}

        {loading ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50 text-sm text-slate-500">
            Loading riders…
          </div>
        ) : null}

        {!loading && !mapError && pins.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="rounded-xl bg-white/95 px-4 py-3 text-center shadow ring-1 ring-slate-200">
              <MapPin className="mx-auto h-5 w-5 text-slate-300" />
              <p className="mt-1 text-xs font-semibold text-slate-700">
                No GPS pings yet
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                When a rider/driver is logged in, their live location appears here
              </p>
            </div>
          </div>
        ) : null}

        <div className="absolute right-3 bottom-3 z-10 space-y-1 rounded-xl border border-[#E9E4F7] bg-white/95 p-2.5 shadow-sm backdrop-blur">
          {LEGEND.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2 text-[10px] font-semibold text-slate-600"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
              {item.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
