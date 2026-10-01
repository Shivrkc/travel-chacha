import { apiFetch } from "../lib/api";
import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useDestinationWeather } from "../hooks/useDestinationWeather";
import { useLiveLocation } from "../hooks/useLiveLocation";
import {
  Compass,
  Star,
  Wallet,
  AlertTriangle,
  Flame,
  Phone,
  Loader2,
  Sparkles,
  Utensils,
  MapPin
} from "lucide-react";

interface Destination {
  id: string;
  name: string;
  tagline: string;
  overview: string;
  bestTime: string;
  budgetRange: string;
  rating: number;
  image: string;
  tags: string[];
  attractions: string[];
  hiddenGems: string[];
  localTips: string[];
  weatherInfo: { temp: string; condition: string };
  food: string[];
  emergencyContacts: { police: string; medical: string };
  lat?: number;
  lng?: number;
}

const normalizeDestination = (raw: any): Destination => {
  const dailyCosts = raw?.daily_costs ?? raw?.dailyCosts ?? raw?.costs ?? {};
  const numericValues = Object.values(dailyCosts).map((value) => {
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      const match = value.replace(/,/g, "").match(/\d+(?:\.\d+)?/);
      return match ? Number(match[0]) : NaN;
    }
    return NaN;
  }).filter((value): value is number => Number.isFinite(value) && value >= 0);

  const budgetRange = typeof raw?.budgetRange === "string"
    ? raw.budgetRange
    : numericValues.length >= 2
      ? `₹${Math.min(...numericValues).toLocaleString("en-IN")} - ₹${Math.max(...numericValues).toLocaleString("en-IN")} / day`
      : numericValues.length === 1
        ? `₹${numericValues[0].toLocaleString("en-IN")} / day`
        : "Not available";

  const asStringArray = (value: any): string[] => {
    if (!Array.isArray(value)) return [];
    return value.map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object") return item.name ?? item.title ?? item.place ?? item.dish ?? "";
      return "";
    }).filter(Boolean);
  };

  const emergency = raw?.emergencyContacts ?? raw?.emergency_contacts ?? {};

  return {
    id: String(raw?.id ?? raw?.slug ?? raw?.name ?? ""),
    slug: String(raw?.slug ?? raw?.id ?? ""),
    name: String(raw?.name ?? raw?.destination ?? "Unknown Destination"),
    tagline: String(raw?.tagline ?? raw?.short_description ?? ""),
    overview: String(raw?.overview ?? raw?.description ?? ""),
    bestTime: String(raw?.bestTime ?? raw?.best_time_to_visit ?? "Not available"),
    budgetRange,
    rating: Number(raw?.rating ?? raw?.safety_rating ?? 0) || 0,
    image: String(raw?.image ?? raw?.cover_image ?? raw?.coverImage ?? (Array.isArray(raw?.gallery_images) ? raw.gallery_images[0] : "") ?? ""),
    tags: asStringArray(raw?.tags),
    attractions: asStringArray(raw?.attractions),
    hiddenGems: asStringArray(raw?.hiddenGems ?? raw?.hidden_gems),
    localTips: asStringArray(raw?.localTips ?? raw?.local_tips),
    weatherInfo: {
      temp: String(raw?.weatherInfo?.temp ?? raw?.weather?.temp ?? ""),
      condition: String(raw?.weatherInfo?.condition ?? raw?.weather?.condition ?? "")
    },
    food: asStringArray(raw?.food ?? raw?.local_food ?? raw?.localFood),
    emergencyContacts: {
      police: String(emergency?.police ?? emergency?.police_help ?? "112"),
      medical: String(emergency?.medical ?? emergency?.medical_help ?? "108")
    },
    lat: Number(raw?.lat ?? raw?.latitude) || undefined,
    lng: Number(raw?.lng ?? raw?.longitude) || undefined
  };
};

export const DestinationExplorerPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [selectedDestId, setSelectedDestId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [budgetDays, setBudgetDays] = useState(5);
  const [budgetStyle, setBudgetStyle] = useState<"budget" | "standard" | "luxury">("standard");

  useEffect(() => {
    fetchDestinations();
  }, []);

  useEffect(() => {
    const destParam = searchParams.get("dest");
    if (destParam) {
      const normalizeLookup = (value: string) =>
        String(value ?? "")
          .trim()
          .toLowerCase()
          .replace(/&/g, "and")
          .replace(/[’'.,()]/g, "")
          .replace(/[\s_-]+/g, "-");
      const match = destinations.find(
        (destination) =>
          destination.id === destParam ||
          destination.slug === destParam ||
          normalizeLookup(destination.name) === normalizeLookup(destParam)
      );
      setSelectedDestId(match?.id || destinations[0]?.id || "");
    } else if (destinations.length > 0) {
      setSelectedDestId(destinations[0].id);
    }
  }, [searchParams, destinations]);

  const fetchDestinations = async () => {
    try {
      setLoadError("");

      const res = await apiFetch("/api/destinations");

      if (!res.ok) {
        let message = `Unable to load destinations (${res.status})`;

        try {
          const errorData = await res.json();
          if (typeof errorData?.message === "string" && errorData.message.trim()) {
            message = errorData.message;
          }
        } catch {
          // Keep the HTTP status message when the response is not JSON.
        }

        throw new Error(message);
      }

      const data = await res.json();

      const destinationRecords = Array.isArray(data)
        ? data
        : Array.isArray(data?.destinations)
          ? data.destinations
          : Array.isArray(data?.data)
            ? data.data
            : [];

      const normalizedDestinations = destinationRecords
        .map(normalizeDestination)
        .filter((destination) => destination.id);

      if (normalizedDestinations.length === 0) {
        throw new Error("No destinations were returned by the server.");
      }

      setDestinations(normalizedDestinations);

      const destParam = searchParams.get("dest");
      const normalizeLookup = (value: string) =>
        String(value ?? "")
          .trim()
          .toLowerCase()
          .replace(/&/g, "and")
          .replace(/[’'.,()]/g, "")
          .replace(/[\s_-]+/g, "-");

      const selectedFromUrl = normalizedDestinations.find(
        (destination) =>
          destination.id === destParam ||
          destination.slug === destParam ||
          normalizeLookup(destination.name) === normalizeLookup(destParam || "")
      );

      setSelectedDestId(
        selectedFromUrl?.id ||
        normalizedDestinations[0]?.id ||
        ""
      );
    } catch (err) {
      console.error(
        "[DestinationExplorer] Failed to load destinations:",
        err
      );
      setDestinations([]);
      setSelectedDestId("");
      setLoadError(
        err instanceof Error
          ? err.message
          : "Unable to load destinations."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (id: string) => {
    setSelectedDestId(id);
    setSearchParams({ dest: id });
  };

  const activeDest = destinations.find((d) => d.id === selectedDestId) || destinations[0];
  const { weather: liveWeather, loading: liveWeatherLoading } = useDestinationWeather(activeDest?.lat, activeDest?.lng);
  const myLocation = useLiveLocation();

  // Real-time budget estimate: the seed data's budgetRange represents a
  // typical 5-day trip, so we derive a per-day rate from it, then scale by
  // the days and travel style the user picks - recalculates instantly as
  // they change either input, no server round-trip needed.
  const STYLE_MULTIPLIER: Record<"budget" | "standard" | "luxury", number> = {
    budget: 0.65,
    standard: 1,
    luxury: 1.75,
  };
  const BASELINE_TRIP_DAYS = 5;
  const budgetNumbers = activeDest?.budgetRange?.match(/[\d,]+/g)?.map((n) => Number(n.replace(/,/g, ""))) || [];
  const avgBaselineBudget = budgetNumbers.length === 2 ? (budgetNumbers[0] + budgetNumbers[1]) / 2 : 0;
  const perDayRate = avgBaselineBudget / BASELINE_TRIP_DAYS;
  const estimatedBudget = Math.round(perDayRate * budgetDays * STYLE_MULTIPLIER[budgetStyle]);
  const estimatedBudgetLow = Math.round(estimatedBudget * 0.85);
  const estimatedBudgetHigh = Math.round(estimatedBudget * 1.15);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  if (loadError || destinations.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-gray-150 shadow-sm p-8 text-center">
          <Compass className="h-10 w-10 text-amber-500 mx-auto mb-4" />
          <h2 className="font-display font-bold text-lg text-gray-900">
            Destinations unavailable
          </h2>
          <p className="text-xs text-gray-500 mt-2 leading-relaxed">
            {loadError || "No destinations are currently available."}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchDestinations();
            }}
            className="mt-5 px-5 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Banner header */}
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="font-display font-extrabold text-3xl text-gray-900 tracking-tight flex items-center justify-center gap-2">
            <Compass className="h-7 w-7 text-amber-500" />
            <span>Destination Explorer</span>
          </h1>
          <p className="text-xs text-gray-500 mt-2">
            Unlock authentic local recommendations, safety advisories, and hidden gems vetted by local boards.
          </p>
          {myLocation.city && myLocation.weather && (
            <div className="inline-flex items-center gap-2 mt-4 bg-white border border-gray-150 shadow-sm rounded-full px-4 py-1.5 text-xs text-gray-600">
              <MapPin className="h-3.5 w-3.5 text-amber-500" />
              <span className="font-semibold text-gray-800">{myLocation.city}{myLocation.country ? `, ${myLocation.country}` : ""}</span>
              <span className="text-gray-300">|</span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 bg-green-500 rounded-full animate-pulse" />
                {myLocation.weather.tempC}°C, {myLocation.weather.condition}
              </span>
            </div>
          )}
        </div>

        {/* Quick Select Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {destinations.map((d) => (
            <button
              key={d.id}
              onClick={() => handleSelect(d.id)}
              className={`relative h-24 rounded-2xl overflow-hidden group border-2 transition-all ${
                activeDest?.id === d.id
                  ? "border-amber-500 ring-2 ring-amber-400/20"
                  : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              <img src={d.image} alt={d.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
              <p className="absolute bottom-3 left-4 font-display font-bold text-sm text-white">{d.name}</p>
            </button>
          ))}
        </div>

        {activeDest && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left overview and details */}
            <div className="lg:col-span-2 space-y-8">
              {/* Cover Card */}
              <div className="bg-white rounded-3xl border border-gray-150 overflow-hidden shadow-sm">
                <div className="relative h-64 sm:h-80 bg-gray-900">
                  <img src={activeDest.image} alt={activeDest.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"></div>
                  <div className="absolute bottom-6 left-6 text-white space-y-1.5">
                    <h2 className="font-display font-extrabold text-2xl sm:text-4xl">{activeDest.name}</h2>
                    <p className="text-xs text-gray-200">{activeDest.tagline}</p>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <h3 className="font-display font-bold text-sm text-gray-900">Overview</h3>
                  <p className="text-xs text-gray-500 leading-relaxed font-sans">{activeDest.overview}</p>
                </div>
              </div>

              {/* Attractions & Hidden Gems Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                {/* Attractions */}
                <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-4 shadow-sm">
                  <h3 className="font-display font-bold text-sm text-gray-900 flex items-center space-x-2">
                    <Star className="h-4.5 w-4.5 text-amber-500 fill-amber-500/15" />
                    <span>Top Attractions</span>
                  </h3>
                  <div className="space-y-2">
                    {(activeDest.attractions || []).map((att, i) => (
                      <div key={i} className="flex items-center space-x-2.5 bg-gray-50 px-3.5 py-3 rounded-2xl border border-gray-100">
                        <span className="h-1.5 w-1.5 bg-amber-500 rounded-full"></span>
                        <span className="text-xs font-semibold text-gray-700">{att}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Hidden Gems */}
                <div className="bg-white rounded-3xl border border-amber-100 p-6 space-y-4 shadow-sm">
                  <h3 className="font-display font-bold text-sm text-gray-900 flex items-center space-x-2">
                    <Flame className="h-4.5 w-4.5 text-rose-500" />
                    <span>Chacha's Hidden Gems</span>
                  </h3>
                  <div className="space-y-2">
                    {(activeDest.hiddenGems || []).map((gem, i) => (
                      <div key={i} className="flex items-center space-x-2.5 bg-amber-50/20 px-3.5 py-3 rounded-2xl border border-amber-100/35">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        <span className="text-xs font-bold text-gray-800">{gem}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Delicacies & Local Food */}
              <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-4 shadow-sm">
                <h3 className="font-display font-bold text-sm text-gray-900 flex items-center space-x-2">
                  <Utensils className="h-4.5 w-4.5 text-amber-500" />
                  <span>Delicacies & Food Guides</span>
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {(activeDest.food || []).map((dish, i) => (
                    <div key={i} className="bg-gray-50 border border-gray-100 px-4 py-3 rounded-2xl text-xs font-semibold text-gray-700">
                      🍽️ {dish}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right details panel */}
            <div className="space-y-8">
              {/* Snapshot Widget */}
              <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-4 shadow-sm">
                <h3 className="font-display font-bold text-sm text-gray-900">Destination Snapshot</h3>
                <div className="space-y-3.5 text-xs">
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-400">Best Season</span>
                    <span className="font-bold text-gray-800">{activeDest.bestTime}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-400">Average Expense</span>
                    <span className="font-bold text-gray-800">{activeDest.budgetRange}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-400 flex items-center gap-1.5">
                      Current Weather
                      {liveWeather && (
                        <span className="flex items-center gap-1 text-[9px] font-bold text-green-600 uppercase tracking-wide">
                          <span className="h-1.5 w-1.5 bg-green-500 rounded-full animate-pulse" /> Live
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-amber-600 font-mono">
                      {liveWeatherLoading
                        ? "Loading..."
                        : liveWeather
                          ? `${liveWeather.tempC}°C (${liveWeather.condition})`
                          : activeDest.weatherInfo?.temp || activeDest.weatherInfo?.condition
                            ? `${activeDest.weatherInfo.temp} (${activeDest.weatherInfo.condition})`
                            : "Not available"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Real-Time Budget Estimator */}
              <div className="bg-white rounded-3xl border border-amber-100 p-6 space-y-4 shadow-sm">
                <div className="flex items-center space-x-2">
                  <Wallet className="h-4.5 w-4.5 text-amber-500" />
                  <h3 className="font-display font-bold text-sm text-gray-900">Live Budget Estimator</h3>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase tracking-wide">
                    <span>Trip Length</span>
                    <span className="text-amber-600">{budgetDays} {budgetDays === 1 ? "day" : "days"}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={14}
                    value={budgetDays}
                    onChange={(e) => setBudgetDays(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(["budget", "standard", "luxury"] as const).map((style) => (
                    <button
                      key={style}
                      onClick={() => setBudgetStyle(style)}
                      className={`py-2 rounded-xl text-[10px] font-bold uppercase tracking-wide border transition-all ${
                        budgetStyle === style
                          ? "bg-amber-500 border-amber-500 text-white"
                          : "bg-gray-50 border-gray-150 text-gray-500 hover:bg-gray-100"
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>

                <div className="bg-gradient-to-br from-amber-50 to-rose-50 rounded-2xl p-4 text-center border border-amber-100/60">
                  <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wide">Estimated Cost</p>
                  <p className="text-2xl font-display font-extrabold text-gray-900 mt-1">
                    ₹{estimatedBudget.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-1">
                    Typical range: ₹{estimatedBudgetLow.toLocaleString("en-IN")} - ₹{estimatedBudgetHigh.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {/* Local Tips & Warnings */}
              <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-4 shadow-sm">
                <h3 className="font-display font-bold text-sm text-gray-900">Local Travel Tips Ji</h3>
                <div className="space-y-3">
                  {(activeDest.localTips || []).map((tip, i) => (
                    <div key={i} className="p-3 bg-amber-50/30 rounded-2xl border border-amber-100/30 text-xs text-amber-950 font-sans leading-relaxed">
                      💡 {tip}
                    </div>
                  ))}
                </div>
              </div>

              {/* Emergency Contacts */}
              <div className="bg-white rounded-3xl border border-rose-100 p-6 space-y-4 shadow-sm">
                <h3 className="font-display font-bold text-sm text-rose-900 flex items-center space-x-2">
                  <AlertTriangle className="h-4.5 w-4.5 text-rose-500" />
                  <span>Emergency Lines</span>
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-rose-50 p-3 rounded-2xl border border-rose-100/50 text-center">
                    <p className="text-[10px] text-rose-700 uppercase font-bold">Police Help</p>
                    <p className="text-sm font-extrabold text-rose-800 mt-1 flex items-center justify-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      <span>{activeDest.emergencyContacts?.police || "112"}</span>
                    </p>
                  </div>
                  <div className="bg-rose-50 p-3 rounded-2xl border border-rose-100/50 text-center">
                    <p className="text-[10px] text-rose-700 uppercase font-bold">Medical Help</p>
                    <p className="text-sm font-extrabold text-rose-800 mt-1 flex items-center justify-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      <span>{activeDest.emergencyContacts?.medical || "108"}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default DestinationExplorerPage;
