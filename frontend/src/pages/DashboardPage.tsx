import { apiFetch } from "../lib/api";
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Trip, Destination } from "../types";
import { useLiveLocation } from "../hooks/useLiveLocation";
import { useDestinationWeather } from "../hooks/useDestinationWeather";
import {
  Calendar,
  Sparkles,
  Wallet,
  CheckSquare,
  Compass,
  ArrowRight,
  TrendingUp,
  CloudSun,
  Plus,
  Trash2,
  Bookmark,
  Bell,
  MessageSquare
} from "lucide-react";

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickExpenseAmount, setQuickExpenseAmount] = useState("");
  const [quickExpenseDesc, setQuickExpenseDesc] = useState("");
  const [selectedTripId, setSelectedTripId] = useState("");

  const [notifications, setNotifications] = useState([
    { id: 1, text: "Pack winter thermals! Kashmir temperatures are dipping to 4°C.", type: "weather" },
    { id: 2, text: "New travel buddy request from Jenny Lin in Anjuna, Goa.", type: "buddy" },
    { id: 3, text: "Goa trip starts in 4 months. Remember to secure your active scooter licenses." }
  ]);
  const [destinations, setDestinations] = useState<Destination[]>([]);

  useEffect(() => {
    fetchTrips();
    apiFetch("/api/destinations")
      .then((res) => (res.ok ? res.json() : []))
      .then(setDestinations)
      .catch(() => setDestinations([]));
  }, []);

  const fetchTrips = async () => {
    try {
      const res = await apiFetch("/api/trips");
      if (res.ok) {
        const data = await res.json();
        setTrips(data);
        if (data.length > 0) {
          setSelectedTripId(data[0].id);
        }
      }
    } catch (err) {
      console.error("Error fetching trips", err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleChecklist = async (tripId: string, itemId: string) => {
    const updatedTrips = trips.map((trip) => {
      if (trip.id === tripId) {
        const updatedChecklist = trip.packingChecklist.map((item) => {
          if (item.id === itemId) {
            return { ...item, checked: !item.checked };
          }
          return item;
        });
        const updatedTrip = { ...trip, packingChecklist: updatedChecklist };
        // Sync back to server async
        apiFetch(`/api/trips/${tripId}`, {
          method: "PUT",
          body: JSON.stringify(updatedTrip),
        });
        return updatedTrip;
      }
      return trip;
    });
    setTrips(updatedTrips);
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTripId || !quickExpenseAmount || !quickExpenseDesc) return;

    try {
      const res = await apiFetch(`/api/trips/${selectedTripId}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(quickExpenseAmount),
          description: quickExpenseDesc,
          category: "Other",
        }),
      });

      if (res.ok) {
        setQuickExpenseAmount("");
        setQuickExpenseDesc("");
        // Reload trips to update totalSpent and progress
        fetchTrips();
      }
    } catch (err) {
      console.error("Error adding expense", err);
    }
  };

  const handleDeleteTrip = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this trip itinerary?")) return;
    try {
      const res = await apiFetch(`/api/trips/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setTrips(prev => prev.filter(t => t.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const activeTrip = trips.find(t => t.id === selectedTripId) || trips[0];
  const activeDestination = destinations.find((d) => d.id === activeTrip?.destinationId);
  const { weather: destinationWeather, loading: destinationWeatherLoading } = useDestinationWeather(
    activeDestination?.lat,
    activeDestination?.lng
  );
  const liveLocation = useLiveLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-2">
          <Sparkles className="h-8 w-8 text-amber-500 animate-spin" />
          <p className="text-sm text-gray-500">Retrieving your personal dashboard Ji...</p>
        </div>
      </div>
    );
  }

  // Prefer live weather for the trip's actual destination; if we don't have
  // coordinates for it (or there's no active trip), fall back to the user's
  // own current location so the widget is never showing made-up numbers.
  const displayWeather = destinationWeather || (!activeDestination ? liveLocation.weather : null);
  const displayLocationName = activeDestination
    ? activeTrip?.destinationName
    : liveLocation.city
      ? `${liveLocation.city}${liveLocation.country ? ", " + liveLocation.country : ""}`
      : activeTrip?.destinationName || "Your location";

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-gray-900 tracking-tight">
              Namaste, {user?.name || "Explorer"}!
            </h1>
            <p className="text-xs text-gray-500">
              Welcome back to Travel Chacha. You have <span className="text-amber-600 font-bold">{trips.length} active trips</span> planned.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/planner"
              className="flex items-center space-x-1 px-4.5 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-500/10 hover:scale-[1.02] transition-transform"
            >
              <Plus className="h-4 w-4" />
              <span>Create New AI Plan</span>
            </Link>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content column */}
          <div className="lg:col-span-2 space-y-8">
            {/* Active Trip Overview Card */}
            {activeTrip ? (
              <div className="bg-white rounded-3xl border border-amber-100 shadow-sm overflow-hidden relative">
                {/* Image Banner */}
                <div className="relative h-44 sm:h-52 bg-gray-900">
                  <img
                    src={
                      activeTrip.destinationId === "goa"
                        ? "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80"
                        : "https://images.unsplash.com/photo-1566837945700-30057527ade0?auto=format&fit=crop&w=1200&q=80"
                    }
                    alt={activeTrip.destinationName}
                    className="w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"></div>
                  <div className="absolute bottom-5 left-6 text-white">
                    <span className="text-[9px] bg-amber-500 text-white font-bold px-2 py-0.5 rounded-full uppercase tracking-widest">
                      {activeTrip.status} Itinerary
                    </span>
                    <h2 className="font-display font-extrabold text-2xl sm:text-3xl mt-1.5">{activeTrip.destinationName}</h2>
                    <p className="text-xs text-gray-200 mt-1 flex items-center space-x-2">
                      <Calendar className="h-3.5 w-3.5 text-amber-400" />
                      <span>
                        {activeTrip.startDate} to {activeTrip.endDate} ({activeTrip.travelStyle})
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteTrip(activeTrip.id)}
                    className="absolute top-4 right-4 p-2 bg-white/20 hover:bg-rose-500/20 text-white hover:text-rose-200 rounded-xl transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Info and Progress Section */}
                <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 border-b border-gray-100">
                  <div className="space-y-1 bg-amber-50/30 p-3.5 rounded-2xl border border-amber-100/50 text-center sm:text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Budget Limit</span>
                    <p className="text-lg font-extrabold text-gray-900">₹{activeTrip.budget}</p>
                  </div>
                  <div className="space-y-1 bg-rose-50/30 p-3.5 rounded-2xl border border-rose-100/50 text-center sm:text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Total Spent</span>
                    <p className="text-lg font-extrabold text-rose-600">₹{activeTrip.spent}</p>
                  </div>
                  <div className="space-y-1 bg-amber-50/30 p-3.5 rounded-2xl border border-amber-100/50 text-center sm:text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Budget Safe Ratio</span>
                    <p className="text-lg font-extrabold text-green-600">
                      {Math.max(0, Math.floor(((activeTrip.budget - activeTrip.spent) / activeTrip.budget) * 100))}% safe
                    </p>
                  </div>
                </div>

                {/* Day 1 Quick View Itinerary list */}
                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-sm text-gray-900">Itinerary Preview</h3>
                    <Link
                      to="/planner"
                      className="text-xs font-semibold text-rose-500 hover:text-rose-600 flex items-center space-x-1"
                    >
                      <span>Open Planner</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>

                  <div className="space-y-3.5">
                    {activeTrip.itinerary.map((day) => (
                      <div key={day.day} className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                        <div className="flex items-center space-x-2 border-b border-gray-200/50 pb-2 mb-2">
                          <span className="text-[9px] bg-amber-500 text-white font-bold px-1.5 py-0.5 rounded">
                            DAY {day.day}
                          </span>
                          <span className="text-xs font-bold text-gray-900">{day.title}</span>
                        </div>
                        <div className="space-y-2">
                          {day.schedule.map((slot, index) => (
                            <div key={index} className="flex justify-between items-start text-xs">
                              <div className="flex items-start space-x-2 text-gray-600">
                                <span className="font-mono text-[10px] text-gray-400 mt-0.5">{slot.time}</span>
                                <span>{slot.activity}</span>
                              </div>
                              {slot.cost ? (
                                <span className="text-amber-600 font-semibold font-mono text-[11px]">
                                  ₹{slot.cost}
                                </span>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-12 text-center space-y-4 shadow-sm">
                <Compass className="h-10 w-10 text-gray-400 mx-auto" />
                <div>
                  <h3 className="font-display font-bold text-lg text-gray-900">No active trips planned beta</h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                    Let Travel Chacha's custom AI model draft a tailored itinerary, budget plan, and packing list.
                  </p>
                </div>
                <Link
                  to="/planner"
                  className="inline-flex items-center space-x-1 px-4.5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-md transition-all"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Start AI Planning Now</span>
                </Link>
              </div>
            )}

            {/* Checklist Tracker & Packing list */}
            {activeTrip && (
              <div className="bg-white rounded-3xl border border-amber-100 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-sm text-gray-900">Checklist progress bar</h3>
                    <p className="text-[10px] text-gray-500">Check off items as you pack them Ji.</p>
                  </div>
                  <span className="text-xs font-bold font-mono text-amber-600">
                    {activeTrip.packingChecklist.filter((item) => item.checked).length} of{" "}
                    {activeTrip.packingChecklist.length} packed
                  </span>
                </div>

                {/* Progress bar */}
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-rose-500 rounded-full transition-all duration-300"
                    style={{
                      width: `${
                        (activeTrip.packingChecklist.filter((item) => item.checked).length /
                          activeTrip.packingChecklist.length) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {activeTrip.packingChecklist.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleToggleChecklist(activeTrip.id, item.id)}
                      className={`flex items-center space-x-3 p-3 rounded-2xl border text-left transition-all ${
                        item.checked
                          ? "bg-amber-500/5 border-amber-500/20 text-gray-400"
                          : "bg-gray-50 border-gray-100 text-gray-700 hover:bg-white hover:border-gray-300"
                      }`}
                    >
                      <CheckSquare
                        className={`h-4.5 w-4.5 transition-colors ${
                          item.checked ? "text-amber-500 fill-amber-500/10" : "text-gray-300"
                        }`}
                      />
                      <div className="flex-1">
                        <p className={`text-xs ${item.checked ? "line-through font-medium" : "font-semibold"}`}>
                          {item.item}
                        </p>
                        <span className="text-[9px] font-mono text-gray-400 capitalize">{item.category}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right sidebar column */}
          <div className="space-y-8">
            {/* Trip Selector Widget if multiple trips */}
            {trips.length > 1 && (
              <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-3 shadow-sm">
                <h3 className="font-display font-bold text-sm text-gray-900">Your Trips</h3>
                <div className="space-y-2">
                  {trips.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setSelectedTripId(t.id)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all flex justify-between items-center ${
                        t.id === selectedTripId
                          ? "bg-amber-50 border-amber-300 text-amber-700 font-bold"
                          : "bg-gray-50 border-gray-100 hover:bg-gray-100 text-gray-600"
                      }`}
                    >
                      <span className="text-xs">{t.destinationName} Itinerary</span>
                      <span className="text-[10px] font-mono font-semibold">₹{t.budget}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions (Log Expense) */}
            {activeTrip && (
              <div className="bg-white rounded-3xl border border-amber-100 shadow-sm p-6 space-y-4">
                <div>
                  <h3 className="font-display font-bold text-sm text-gray-900">Log Quick Expense</h3>
                  <p className="text-[10px] text-gray-500">Log tea, taxi, or souvenir expenses immediately.</p>
                </div>

                <form onSubmit={handleAddExpense} className="space-y-3">
                  <div>
                    <input
                      type="number"
                      required
                      placeholder="Amount (e.g. 150)"
                      value={quickExpenseAmount}
                      onChange={(e) => setQuickExpenseAmount(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all font-mono"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      required
                      placeholder="Description (e.g. Chai & Samosa)"
                      value={quickExpenseDesc}
                      onChange={(e) => setQuickExpenseDesc(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs shadow-md shadow-amber-500/10 transition-all flex items-center justify-center space-x-1"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Add Expense</span>
                  </button>
                </form>
              </div>
            )}

            {/* Weather Widget */}
            <div className="bg-gradient-to-br from-amber-500 to-rose-500 rounded-3xl p-6 text-white space-y-4 shadow-lg shadow-rose-500/10">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[9px] bg-white/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-bold flex items-center gap-1 w-fit">
                    {displayWeather && <span className="h-1.5 w-1.5 bg-green-300 rounded-full animate-pulse" />}
                    {displayWeather ? "Live Weather" : "Weather Outlook"}
                  </span>
                  <h3 className="font-display font-extrabold text-xl mt-1.5">
                    {displayLocationName}
                  </h3>
                </div>
                <CloudSun className="h-10 w-10 text-white animate-pulse" />
              </div>

              {destinationWeatherLoading || (liveLocation.loading && !activeDestination) ? (
                <p className="text-xs text-amber-100">Fetching current conditions...</p>
              ) : displayWeather ? (
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-3xl font-display font-extrabold tracking-tight">{displayWeather.tempC}°C</p>
                    <p className="text-xs text-amber-100 capitalize">{displayWeather.condition}</p>
                  </div>
                  <div className="text-right text-[10px] text-amber-100">
                    <p>Humidity: {displayWeather.humidity}%</p>
                    <p>Wind: {displayWeather.windKph} km/h</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-amber-100">
                  {liveLocation.denied
                    ? "Enable location access in your browser to see live weather here."
                    : "Weather data unavailable right now."}
                </p>
              )}
            </div>

            {/* Notifications Widget */}
            <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-4 shadow-sm">
              <div className="flex justify-between items-center">
                <h3 className="font-display font-bold text-sm text-gray-900">Notifications</h3>
                <Bell className="h-4 w-4 text-gray-400" />
              </div>

              <div className="space-y-3">
                {notifications.map((n) => (
                  <div key={n.id} className="flex space-x-2.5 items-start bg-gray-50 p-3 rounded-2xl border border-gray-100">
                    <span className="h-1.5 w-1.5 bg-amber-500 rounded-full mt-1.5 flex-shrink-0 animate-ping"></span>
                    <p className="text-xs text-gray-600 leading-relaxed font-sans">{n.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Advisor Tips */}
            <div className="bg-amber-50/50 border border-amber-200/50 rounded-3xl p-6 space-y-4 shadow-sm">
              <div className="flex items-center space-x-2">
                <Sparkles className="h-5 w-5 text-amber-600 animate-pulse" />
                <h3 className="font-display font-bold text-sm text-amber-900">Chacha's Smart Suggestion</h3>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed font-sans italic">
                "Beta, you have spent ₹4,200 out of your ₹25,000 budget. You are in excellent health. To save even more in Goa, try to book scooters near Vagator village rather than directly at the airport cab counters Ji."
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;