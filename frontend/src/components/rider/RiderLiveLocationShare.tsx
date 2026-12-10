"use client";

import { useEffect, useRef, useState } from "react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/api";
const DEFAULT_INTERVAL_MS = 45_000;

function authHeaders(): HeadersInit {
  const raw =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const token = raw ? raw.replace(/^"|"$/g, "") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function locationSource(): "WEB" | "PWA" {
  if (typeof window === "undefined") return "WEB";
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return standalone ? "PWA" : "WEB";
}

/**
 * While a Driver is logged in, share GPS to rider-tracking (HR SaaS ESS pattern).
 * Admin can pass riderAutoId via localStorage `riderTrackAs` for testing.
 */
export default function RiderLiveLocationShare() {
  const [enabled, setEnabled] = useState(false);
  const [minIntervalMs, setMinIntervalMs] = useState(DEFAULT_INTERVAL_MS);
  const [riderAutoId, setRiderAutoId] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastPostAtRef = useRef(0);
  const postingRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;

    (async () => {
      try {
        const rawUser = localStorage.getItem("user");
        const user = rawUser ? JSON.parse(rawUser) : null;
        const role = user?.role as string | undefined;
        const trackAs = localStorage.getItem("riderTrackAs")?.trim() || "";

        if (role !== "Driver" && !(role === "Admin" && trackAs)) {
          setEnabled(false);
          return;
        }

        const qs =
          role === "Admin" && trackAs
            ? `?riderAutoId=${encodeURIComponent(trackAs)}`
            : "";
        const res = await fetch(`${API_BASE}/rider-tracking/me/status${qs}`, {
          headers: authHeaders(),
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;

        setEnabled(Boolean(data.trackingAllowed));
        setRiderAutoId(data.riderAutoId || trackAs || null);
        setMinIntervalMs(
          Math.max(
            DEFAULT_INTERVAL_MS,
            (Number(data.minIntervalSeconds) || 25) * 1000,
          ),
        );
      } catch {
        if (!cancelled) setEnabled(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!enabled || !navigator.geolocation) return;

    const postPing = (coords: GeolocationCoordinates) => {
      if (document.visibilityState === "hidden") return;
      if (postingRef.current) return;
      const now = Date.now();
      if (now - lastPostAtRef.current < minIntervalMs) return;
      postingRef.current = true;
      lastPostAtRef.current = now;

      const body: Record<string, unknown> = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracyMeters:
          typeof coords.accuracy === "number" ? coords.accuracy : undefined,
        source: locationSource(),
      };
      if (riderAutoId) body.riderAutoId = riderAutoId;

      void fetch(`${API_BASE}/rider-tracking/me/location`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(body),
      })
        .catch(() => {
          /* ignore transient network */
        })
        .finally(() => {
          postingRef.current = false;
        });
    };

    const id = navigator.geolocation.watchPosition(
      (pos) => postPing(pos.coords),
      () => {
        /* permission denied / unavailable */
      },
      { enableHighAccuracy: true, maximumAge: 15_000, timeout: 20_000 },
    );
    watchIdRef.current = id;

    return () => {
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [enabled, minIntervalMs, riderAutoId]);

  return null;
}
