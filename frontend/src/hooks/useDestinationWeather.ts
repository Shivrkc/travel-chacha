import { useEffect, useState } from "react";
import { fetchLiveWeather, LiveWeather } from "../lib/weather";

// Fetches live current weather for a destination's known coordinates.
// Returns null while loading or if the destination has no coordinates on file
// (older seed data) or the lookup fails - callers should fall back to the
// destination's static weatherInfo field in that case.
export function useDestinationWeather(lat?: number, lng?: number) {
  const [weather, setWeather] = useState<LiveWeather | null>(null);
  const [loading, setLoading] = useState(!!(lat && lng));

  useEffect(() => {
    if (lat == null || lng == null) {
      setWeather(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchLiveWeather({ lat, lng })
      .then((w) => {
        if (!cancelled) setWeather(w);
      })
      .catch(() => {
        if (!cancelled) setWeather(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lat, lng]);

  return { weather, loading };
}
