import { useEffect, useState } from "react";
import { getBrowserLocation, reverseGeocode, fetchLiveWeather, LiveWeather } from "../lib/weather";

interface LiveLocationState {
  loading: boolean;
  // null denied/error means we simply don't show the widget - never block the page for it.
  denied: boolean;
  city: string | null;
  country: string | null;
  weather: LiveWeather | null;
  coords: { lat: number; lng: number } | null;
}

// Detects the user's current city and live weather using the browser's
// geolocation permission. If the user denies permission or it fails for any
// reason, this resolves to a "denied" state rather than throwing - callers
// should hide the widget or show a small opt-in prompt instead of an error.
export function useLiveLocation() {
  const [state, setState] = useState<LiveLocationState>({
    loading: true,
    denied: false,
    city: null,
    country: null,
    weather: null,
    coords: null,
  });

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const coords = await getBrowserLocation();
        const [location, weather] = await Promise.all([
          reverseGeocode(coords).catch(() => ({ city: "Your location", country: "" })),
          fetchLiveWeather(coords),
        ]);
        if (!cancelled) {
          setState({
            loading: false,
            denied: false,
            city: location.city,
            country: location.country,
            weather,
            coords,
          });
        }
      } catch {
        if (!cancelled) {
          setState((s) => ({ ...s, loading: false, denied: true }));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
