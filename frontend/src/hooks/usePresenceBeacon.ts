import { useEffect } from "react";
import { apiFetch } from "../lib/api";
import { useLiveLocation } from "./useLiveLocation";
import { useAuth } from "../contexts/AuthContext";

const BEACON_INTERVAL_MS = 3 * 60 * 1000; // every 3 minutes

// Runs once at the app layout level. While the user is logged in and has
// granted location access, periodically pings the backend with their
// current lat/lng so the Community page can show "who's traveling here
// right now" to other real users. Silently does nothing if location
// permission was denied - never blocks or nags the user for it.
export function usePresenceBeacon() {
  const { user } = useAuth();
  const liveLocation = useLiveLocation();

  useEffect(() => {
    if (!user || !liveLocation.coords) return;

    const sendBeacon = () => {
      apiFetch("/api/auth/presence", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: liveLocation.coords!.lat,
          lng: liveLocation.coords!.lng,
          city: liveLocation.city,
        }),
      }).catch(() => {
        // Presence tracking is a nice-to-have, never surface this failure to the user
      });
    };

    sendBeacon();
    const interval = setInterval(sendBeacon, BEACON_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [user, liveLocation.coords, liveLocation.city]);
}