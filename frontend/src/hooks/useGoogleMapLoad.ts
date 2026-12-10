import { useEffect, useRef, useState } from "react";

type GoogleMapsWindow = Window & {
  google?: typeof google;
  __humberMapsReadyPromise?: Promise<void>;
};

function mapsApiReady() {
  const MapCtor = window.google?.maps?.Map as unknown;
  return typeof MapCtor === "function";
}

/**
 * Wait until google.maps.Map is a real constructor.
 * Script tags with `loading=async` fire onload before Map is usable.
 */
async function waitForMapsConstructor(timeoutMs = 15000): Promise<void> {
  const w = window as GoogleMapsWindow;

  if (mapsApiReady()) return;

  if (w.google?.maps?.importLibrary) {
    try {
      await w.google.maps.importLibrary("maps");
      if (mapsApiReady()) return;
    } catch {
      /* fall through to poll */
    }
  }

  const started = Date.now();
  await new Promise<void>((resolve, reject) => {
    const tick = () => {
      if (mapsApiReady()) {
        resolve();
        return;
      }
      if (Date.now() - started > timeoutMs) {
        reject(new Error("Google Maps Map constructor not ready"));
        return;
      }
      window.setTimeout(tick, 50);
    };
    tick();
  });
}

function loadGoogleMapsScript(): Promise<void> {
  const w = window as GoogleMapsWindow;
  if (w.__humberMapsReadyPromise) return w.__humberMapsReadyPromise;

  w.__humberMapsReadyPromise = new Promise<void>((resolve, reject) => {
    const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
    if (!key) {
      reject(new Error("NEXT_PUBLIC_GOOGLE_MAPS_KEY missing"));
      return;
    }

    const finish = () => {
      void waitForMapsConstructor()
        .then(() => resolve())
        .catch(reject);
    };

    const existing = document.getElementById(
      "google-maps",
    ) as HTMLScriptElement | null;

    if (existing) {
      if (mapsApiReady()) {
        resolve();
        return;
      }
      if (w.google?.maps) {
        finish();
        return;
      }
      existing.addEventListener("load", finish, { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Google Maps script failed")),
        { once: true },
      );
      // Script already in DOM but may have loaded before listeners — poll too.
      void waitForMapsConstructor().then(resolve).catch(() => {
        /* wait for load event */
      });
      return;
    }

    const script = document.createElement("script");
    script.id = "google-maps";
    // Do not use loading=async — it leaves Map as a non-constructor stub.
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = finish;
    script.onerror = () => reject(new Error("Google Maps script failed"));
    document.body.appendChild(script);
  });

  return w.__humberMapsReadyPromise;
}

export default function useGoogleMapLoad() {
  const [loadGoogleMap, setLoadGoogleMap] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (startedRef.current) return;
    startedRef.current = true;

    void loadGoogleMapsScript()
      .then(() => setLoadGoogleMap(true))
      .catch((err) => {
        console.error(err);
        setLoadGoogleMap(false);
      });
  }, []);

  return loadGoogleMap;
}
