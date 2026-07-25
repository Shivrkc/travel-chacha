import React, { useState } from "react";
import { apiFetch } from "../lib/api";
import { Plane, Hotel, Loader2, ExternalLink, Search } from "lucide-react";

interface HotelResult {
  name: string;
  price: number | null;
  currency: string;
  rating: number | null;
  image: string | null;
  deeplink: string | null;
}

interface FlightResult {
  price: number | null;
  currency: string;
  airline: string;
  from: string;
  to: string;
  durationMinutes: number | null;
  stops: number | null;
  departure: string | null;
  arrival: string | null;
  deeplink: string | null;
}

interface FallbackLink {
  provider: string;
  url: string;
}

interface SearchResponse<T> {
  source: "cache" | "live" | "fallback";
  liveUnavailable: boolean;
  results: T[];
  fallbackLinks?: FallbackLink[];
}

export const BookingComparePage: React.FC = () => {
  const [tab, setTab] = useState<"hotels" | "flights">("hotels");

  // Hotel form
  const [hDestination, setHDestination] = useState("Goa");
  const [hCheckin, setHCheckin] = useState("");
  const [hCheckout, setHCheckout] = useState("");
  const [hAdults, setHAdults] = useState(2);

  // Flight form
  const [fOrigin, setFOrigin] = useState("Mumbai");
  const [fDestination, setFDestination] = useState("Goa");
  const [fDate, setFDate] = useState("");
  const [fAdults, setFAdults] = useState(1);

  const [loading, setLoading] = useState(false);
  const [hotelResults, setHotelResults] = useState<HotelResult[]>([]);
  const [flightResults, setFlightResults] = useState<FlightResult[]>([]);
  const [fallbackLinks, setFallbackLinks] = useState<FallbackLink[]>([]);
  const [liveUnavailable, setLiveUnavailable] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearchHotels = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hDestination || !hCheckin || !hCheckout) return;
    setLoading(true);
    setSearched(true);
    try {
      const params = new URLSearchParams({ destination: hDestination, checkin: hCheckin, checkout: hCheckout, adults: String(hAdults) });
      const res = await apiFetch(`/api/booking/hotels?${params.toString()}`);
      if (res.ok) {
        const data: SearchResponse<HotelResult> = await res.json();
        setHotelResults(data.results);
        setFallbackLinks(data.fallbackLinks || []);
        setLiveUnavailable(data.liveUnavailable);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchFlights = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fOrigin || !fDestination || !fDate) return;
    setLoading(true);
    setSearched(true);
    try {
      const params = new URLSearchParams({ origin: fOrigin, destination: fDestination, date: fDate, adults: String(fAdults) });
      const res = await apiFetch(`/api/booking/flights?${params.toString()}`);
      if (res.ok) {
        const data: SearchResponse<FlightResult> = await res.json();
        setFlightResults(data.results);
        setFallbackLinks(data.fallbackLinks || []);
        setLiveUnavailable(data.liveUnavailable);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-gray-900">Compare & Book</h1>
          <p className="text-xs text-gray-500 mt-1">Compare live hotel and flight prices, then book on whichever site is cheapest.</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-white p-1.5 rounded-2xl border border-gray-150 w-fit">
          <button
            onClick={() => setTab("hotels")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${tab === "hotels" ? "bg-amber-500 text-white" : "text-gray-500 hover:bg-gray-50"}`}
          >
            <Hotel className="h-3.5 w-3.5" /> Hotels
          </button>
          <button
            onClick={() => setTab("flights")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${tab === "flights" ? "bg-amber-500 text-white" : "text-gray-500 hover:bg-gray-50"}`}
          >
            <Plane className="h-3.5 w-3.5" /> Flights
          </button>
        </div>

        {/* Hotel search form */}
        {tab === "hotels" && (
          <form onSubmit={handleSearchHotels} className="bg-white rounded-3xl border border-gray-150 shadow-sm p-6 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input required placeholder="Destination (e.g. Goa)" value={hDestination} onChange={(e) => setHDestination(e.target.value)} className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:col-span-1" />
            <input required type="date" value={hCheckin} onChange={(e) => setHCheckin(e.target.value)} className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs" />
            <input required type="date" value={hCheckout} onChange={(e) => setHCheckout(e.target.value)} className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs" />
            <div className="flex gap-2">
              <input type="number" min={1} value={hAdults} onChange={(e) => setHAdults(Number(e.target.value))} className="w-16 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs" />
              <button type="submit" className="flex-1 flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold">
                <Search className="h-3.5 w-3.5" /> Search
              </button>
            </div>
          </form>
        )}

        {/* Flight search form */}
        {tab === "flights" && (
          <form onSubmit={handleSearchFlights} className="bg-white rounded-3xl border border-gray-150 shadow-sm p-6 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input required placeholder="From (e.g. Mumbai)" value={fOrigin} onChange={(e) => setFOrigin(e.target.value)} className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs" />
            <input required placeholder="To (e.g. Goa)" value={fDestination} onChange={(e) => setFDestination(e.target.value)} className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs" />
            <input required type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs" />
            <div className="flex gap-2">
              <input type="number" min={1} value={fAdults} onChange={(e) => setFAdults(Number(e.target.value))} className="w-16 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs" />
              <button type="submit" className="flex-1 flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold">
                <Search className="h-3.5 w-3.5" /> Search
              </button>
            </div>
          </form>
        )}

        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
          </div>
        )}

        {/* Live unavailable notice + fallback links */}
        {!loading && searched && liveUnavailable && (
          <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 space-y-3">
            <p className="text-xs text-amber-800 font-semibold">
              Live prices are temporarily unavailable — check directly on these sites instead:
            </p>
            <div className="flex flex-wrap gap-2">
              {fallbackLinks.map((f) => (
                <a key={f.provider} href={f.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-4 py-2 bg-white border border-amber-300 text-amber-700 rounded-xl text-xs font-bold hover:bg-amber-100 transition-all">
                  {f.provider} <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Hotel results */}
        {!loading && tab === "hotels" && hotelResults.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {hotelResults.map((h, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-gray-150 shadow-sm p-4 flex gap-3">
                {h.image && <img src={h.image} alt={h.name} className="h-16 w-16 rounded-xl object-cover flex-shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-900 truncate">{h.name}</p>
                  {h.rating != null && <p className="text-[10px] text-amber-500 font-semibold">⭐ {h.rating}</p>}
                  <p className="text-sm font-extrabold text-green-600 mt-1">{h.currency} {h.price}</p>
                </div>
                {h.deeplink && (
                  <a href={h.deeplink} target="_blank" rel="noopener noreferrer" className="self-center px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white rounded-xl text-[10px] font-bold flex-shrink-0">
                    Book
                  </a>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Flight results */}
        {!loading && tab === "flights" && flightResults.length > 0 && (
          <div className="space-y-3">
            {flightResults.map((f, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-gray-150 shadow-sm p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-900">{f.airline}</p>
                  <p className="text-[10px] text-gray-400">{f.from} → {f.to} • {f.stops === 0 ? "Non-stop" : `${f.stops} stop(s)`}{f.durationMinutes ? ` • ${Math.floor(f.durationMinutes / 60)}h ${f.durationMinutes % 60}m` : ""}</p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <p className="text-sm font-extrabold text-green-600">{f.currency} {f.price}</p>
                  {f.deeplink && (
                    <a href={f.deeplink} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white rounded-xl text-[10px] font-bold">
                      Book
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingComparePage;