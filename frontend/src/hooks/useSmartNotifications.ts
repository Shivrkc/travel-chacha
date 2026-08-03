import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { fetchLiveWeather } from "../lib/weather";

export interface SmartNotification {
  id: string;
  text: string;
  type: "weather" | "trip" | "community" | "connect";
  read: boolean;
  // Follow-request specific fields
  requestId?: string;
  requesterAvatar?: string;
  requesterName?: string;
}

// Weather conditions worth actually alerting someone about - anything past
// this bar is noise, not a notification.
function isNoteworthyWeather(condition: string, tempC: number): boolean {
  const c = condition.toLowerCase();
  return (
    c.includes("rain") ||
    c.includes("storm") ||
    c.includes("snow") ||
    c.includes("thunder") ||
    tempC <= 8 ||
    tempC >= 38
  );
}

// Builds real notifications from the user's actual data - upcoming trip
// countdowns, live weather alerts for trip destinations, recent community
// posts, pending follow requests, and pending connect requests. Replaces
// the old hardcoded fake notification list.
export function useSmartNotifications() {
  const [notifications, setNotifications] = useState<SmartNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function build() {
      const items: SmartNotification[] = [];

      try {
        const [tripsRes, destRes, postsRes, connectRes, followReqRes] = await Promise.all([
          apiFetch("/api/trips"),
          apiFetch("/api/destinations"),
          apiFetch("/api/posts"),
          apiFetch("/api/community/connect/pending"),
          apiFetch("/api/follow/requests"),
        ]);

        const trips = tripsRes.ok ? await tripsRes.json() : [];
        const destinations = destRes.ok ? await destRes.json() : [];
        const posts = postsRes.ok ? await postsRes.json() : [];
        const pendingConnects = connectRes.ok ? await connectRes.json() : [];
        const pendingFollowReqs = followReqRes.ok ? await followReqRes.json() : [];

        // Follow requests (from private account followers)
        for (const req of pendingFollowReqs) {
          const displayName = req.name + (req.username ? ` (@${req.username})` : "");
          items.push({
            id: `follow-req-${req.requestId}`,
            text: `${displayName} wants to follow you.`,
            type: "connect",
            read: false,
            requestId: req.requestId,
            requesterAvatar: req.avatar || "",
            requesterName: req.name,
          });
        }

        for (const req of pendingConnects) {
          items.push({
            id: `connect-${req.id}`,
            text: `${req.fromUserName} wants to connect with you on the ${req.destinationId} board!`,
            type: "connect",
            read: false,
          });
        }

        const upcomingTrips = trips.filter((t: any) => t.status !== "completed");

        for (const trip of upcomingTrips.slice(0, 3)) {
          const daysLeft = Math.ceil((new Date(trip.startDate).getTime() - Date.now()) / (1000 * 3600 * 24));
          if (daysLeft > 0) {
            items.push({
              id: `trip-${trip.id}`,
              text:
                daysLeft <= 7
                  ? `Only ${daysLeft} day${daysLeft === 1 ? "" : "s"} left for your ${trip.destinationName} trip - finish packing Ji!`
                  : `${daysLeft} days left for your ${trip.destinationName} trip.`,
              type: "trip",
              read: false,
            });
          }

          const dest = destinations.find((d: any) => d.id === trip.destinationId);
          if (dest?.lat != null && dest?.lng != null) {
            try {
              const weather = await fetchLiveWeather({ lat: dest.lat, lng: dest.lng });
              if (weather && isNoteworthyWeather(weather.condition, weather.tempC)) {
                items.push({
                  id: `weather-${trip.id}`,
                  text: `Live weather alert for ${trip.destinationName}: ${weather.condition}, ${weather.tempC}°C right now. Pack accordingly!`,
                  type: "weather",
                  read: false,
                });
              }
            } catch {
              // Weather lookup failing shouldn't block the rest of the notifications
            }
          }
        }

        const myDestIds = new Set(upcomingTrips.map((t: any) => t.destinationId));
        const relevantPosts = posts
          .filter((p: any) => myDestIds.has(p.destinationId))
          .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 2);

        for (const post of relevantPosts) {
          items.push({
            id: `post-${post.id}`,
            text: `New on ${post.destinationName} board: "${post.title}"`,
            type: "community",
            read: false,
          });
        }
      } catch (err) {
        console.error("Failed to build live notifications", err);
      }

      if (!cancelled) {
        setNotifications(
          items.length > 0
            ? items
            : [
                {
                  id: "welcome",
                  text: "Welcome to Travel Chacha! Plan your first trip to start seeing live updates here.",
                  type: "trip",
                  read: false,
                },
              ]
        );
        setLoading(false);
      }
    }

    build();
    const intervalId = setInterval(build, 60000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, []);

  return { notifications, setNotifications, loading };
}
