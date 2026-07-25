import { apiFetch } from "../lib/api";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  Loader2,
  Calendar,
  Wallet,
  Compass,
  CheckCircle,
  ArrowRight,
  Info,
  MapPin,
  Map,
  ShoppingBag,
  Utensils,
  CheckSquare
} from "lucide-react";
import { Trip } from "../types";

export const TripPlannerPage: React.FC = () => {
  const navigate = useNavigate();
  const [startingCity, setStartingCity] = useState("Mumbai");
  const [destination, setDestination] = useState("goa");
  const [destinationName, setDestinationName] = useState("Goa");
  const [budget, setBudget] = useState("30000");
  const [startDate, setStartDate] = useState("2026-11-12");
  const [endDate, setEndDate] = useState("2026-11-16");
  const [travelStyle, setTravelStyle] = useState("Leisure");
  const [groupType, setGroupType] = useState("Friends");
  const [transport, setTransport] = useState("Flight");
  const [selectedInterests, setSelectedInterests] = useState<string[]>(["Beach", "Cafes"]);

  const [loading, setLoading] = useState(false);
  const [generatedTrip, setGeneratedTrip] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<"itinerary" | "hotels" | "checklist">("itinerary");
  const [previewChecked, setPreviewChecked] = useState<Set<number>>(new Set());

  // Populated from GET /api/destinations so every seeded destination shows up
  // here automatically - no hardcoding needed when new destinations are added.
  const [destinationsList, setDestinationsList] = useState<{ id: string; name: string }[]>([
    { id: "goa", name: "Goa" },
  ]);

  useEffect(() => {
    const loadDestinations = async () => {
      try {
        const res = await apiFetch("/api/destinations");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setDestinationsList(data.map((d: any) => ({ id: d.id, name: d.name })));
          }
        }
      } catch (err) {
        console.error("Failed to load destinations, using fallback list", err);
      }
    };
    loadDestinations();
  }, []);

  const handleInterestToggle = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setGeneratedTrip(null);

    const destObj = destinationsList.find((d) => d.id === destination);
    const destName = destObj ? destObj.name : "Goa";
    setDestinationName(destName);

    try {
      const res = await apiFetch("/api/trips/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startingCity,
          destinationId: destination,
          destinationName: destName,
          budget: Number(budget),
          startDate,
          endDate,
          travelStyle,
          groupType,
          interests: selectedInterests,
          transport,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setGeneratedTrip(data);
        setPreviewChecked(new Set());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTrip = async () => {
    if (!generatedTrip) return;
    try {
      const tripToSave = {
        destinationId: destination,
        destinationName,
        startDate,
        endDate,
        startingCity,
        budget: Number(budget),
        spent: 0,
        travelStyle,
        groupType,
        interests: selectedInterests,
        transport,
        itinerary: generatedTrip.itinerary || [],
        hotelSuggestions: generatedTrip.hotelSuggestions || [],
        foodSuggestions: generatedTrip.foodSuggestions || [],
        packingChecklist: (generatedTrip.packingChecklist || []).map((item: any, i: number) => ({
          id: `item_${Date.now()}_${i}`,
          item: item.item,
          category: item.category || "Packing",
          checked: false,
        })),
        saved: true,
        status: "upcoming",
      };
      const res = await apiFetch("/api/trips", {
        method: "POST",
        body: JSON.stringify(tripToSave),
      });

      if (res.ok) {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Header */}
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="font-display font-extrabold text-3xl text-gray-900 tracking-tight flex items-center justify-center gap-2">
            <Sparkles className="h-7 w-7 text-amber-500 animate-pulse" />
            <span>AI Trip Planner</span>
          </h1>
          <p className="text-xs text-gray-500 mt-2">
            Let Chacha's expert intelligence generate a fully loaded custom itinerary based on your wallet Ji.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form Side */}
          <div className="bg-white rounded-3xl border border-amber-100 p-6 space-y-6 shadow-sm h-fit">
            <h3 className="font-display font-bold text-sm text-gray-900">Configure Trip Profile</h3>

            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Starting City</label>
                <input
                  type="text"
                  required
                  value={startingCity}
                  onChange={(e) => setStartingCity(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Destination</label>
                  <select
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all font-semibold"
                  >
                    {destinationsList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Budget (INR)</label>
                  <input
                    type="number"
                    required
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-[11px] focus:outline-none focus:border-amber-400 focus:bg-white transition-all font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-[11px] focus:outline-none focus:border-amber-400 focus:bg-white transition-all font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Travel Style</label>
                  <select
                    value={travelStyle}
                    onChange={(e) => setTravelStyle(e.target.value)}
                    className="w-full px-2 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all"
                  >
                    <option value="Backpacker">Backpacker</option>
                    <option value="Leisure">Leisure</option>
                    <option value="Adventure">Adventure</option>
                    <option value="Luxury">Luxury</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Group Size</label>
                  <select
                    value={groupType}
                    onChange={(e) => setGroupType(e.target.value)}
                    className="w-full px-2 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all"
                  >
                    <option value="Solo">Solo</option>
                    <option value="Couple">Couple</option>
                    <option value="Friends">Friends</option>
                    <option value="Family">Family</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Transport Mode</label>
                <select
                  value={transport}
                  onChange={(e) => setTransport(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none"
                >
                  <option value="Flight">Flight (Fastest)</option>
                  <option value="Train">Train (Scenic)</option>
                  <option value="Bus">Volvo Sleeper</option>
                  <option value="Bike">Royal Enfield Bike</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Interests</label>
                <div className="flex flex-wrap gap-1.5">
                  {["Beach", "Nature", "Hidden Gems", "Cafes", "Nightlife", "Snow", "Temples"].map((interest) => {
                    const isSelected = selectedInterests.includes(interest);
                    return (
                      <button
                        type="button"
                        key={interest}
                        onClick={() => handleInterestToggle(interest)}
                        className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                          isSelected
                            ? "bg-amber-500 border-amber-600 text-white shadow-sm"
                            : "bg-gray-50 border-gray-150 text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 disabled:from-gray-300 text-white rounded-2xl text-xs font-bold transition-all shadow-md shadow-rose-500/10 flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    <span>Chacha is calculating beta...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4.5 w-4.5" />
                    <span>Generate AI Itinerary</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Results Side */}
          <div className="lg:col-span-2">
            {generatedTrip ? (
              <div className="bg-white rounded-3xl border border-gray-150 overflow-hidden shadow-sm flex flex-col h-full min-h-[500px]">
                {/* Result header */}
                <div className="bg-gray-900 text-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <span className="text-[9px] bg-amber-500 text-white font-extrabold px-2 py-0.5 rounded-full uppercase tracking-widest font-mono">
                      Generated Master Plan
                    </span>
                    <h3 className="font-display font-extrabold text-xl mt-1.5 capitalize">
                      {startingCity} to {destinationName} Itinerary
                    </h3>
                  </div>
                  <button
                    onClick={handleSaveTrip}
                    className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 rounded-xl text-xs font-bold shadow-lg shadow-rose-500/10 hover:scale-[1.02] transition-transform flex items-center space-x-1"
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span>Activate Plan</span>
                  </button>
                </div>

                {/* Tab controls */}
                <div className="flex border-b border-gray-100">
                  {(["itinerary", "hotels", "checklist"] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
                        activeTab === tab
                          ? "border-amber-500 text-amber-600"
                          : "border-transparent text-gray-400 hover:text-gray-600"
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Tab Contents */}
                <div className="flex-1 p-6 overflow-y-auto">
                  {activeTab === "itinerary" && (
                    <div className="space-y-4">
                      {generatedTrip.itinerary.map((day: any) => (
                        <div key={day.day} className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                          <div className="flex items-center space-x-2 border-b border-gray-200/50 pb-2 mb-3">
                            <span className="text-[10px] bg-amber-500 text-white font-bold px-1.5 py-0.5 rounded font-mono">
                              DAY {day.day}
                            </span>
                            <span className="text-xs font-bold text-gray-800">{day.title}</span>
                          </div>
                          <div className="space-y-3">
                            {day.schedule.map((slot: any, idx: number) => (
                              <div key={idx} className="flex justify-between items-start text-xs border-l-2 border-amber-300 pl-3.5 py-0.5">
                                <div className="space-y-0.5">
                                  <p className="font-mono text-[10px] text-gray-400">{slot.time}</p>
                                  <p className="font-semibold text-gray-700">{slot.activity}</p>
                                </div>
                                {slot.cost ? (
                                  <span className="text-amber-600 font-bold font-mono text-[11px]">
                                    ₹{slot.cost}
                                  </span>
                                ) : (
                                  <span className="text-gray-400 font-mono text-[10px]">Free</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === "hotels" && (
                    <div className="space-y-6">
                      {/* Hotels */}
                      <div className="space-y-3">
                        <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-amber-500" />
                          <span>Suggested Lodgings Stays</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {generatedTrip.hotelSuggestions.map((h: any, idx: number) => (
                            <div key={idx} className="bg-gray-50 rounded-2xl p-4 border border-gray-100 text-left">
                              <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider">{h.type}</p>
                              <h5 className="font-semibold text-sm text-gray-900 mt-1">{h.name}</h5>
                              <p className="font-mono text-xs text-gray-500 mt-2 font-bold">
                                Est: ₹{h.price}/night
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Foods */}
                      <div className="space-y-3">
                        <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                          <Utensils className="h-4 w-4 text-rose-500" />
                          <span>Delicacy suggestions</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {generatedTrip.foodSuggestions.map((f: any, idx: number) => (
                            <div key={idx} className="bg-gray-50 rounded-2xl p-4 border border-gray-100 text-left">
                              <div className="flex justify-between items-start">
                                <h5 className="font-semibold text-xs text-gray-900">{f.name}</h5>
                                <span className="text-[10px] bg-amber-50 text-amber-600 font-bold px-1.5 py-0.5 rounded">
                                  ★ {f.rating}
                                </span>
                              </div>
                              <p className="text-[10px] text-gray-500 mt-1 capitalize">Cuisine: {f.cuisine}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "checklist" && (
                    <div className="space-y-3">
                      <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                        <ShoppingBag className="h-4 w-4 text-amber-500" />
                        <span>Chacha's Custom Packing list</span>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {generatedTrip.packingChecklist.map((item: any, idx: number) => {
                          const isChecked = previewChecked.has(idx);
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setPreviewChecked((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(idx)) next.delete(idx);
                                  else next.add(idx);
                                  return next;
                                })
                              }
                              className={`p-3 border rounded-2xl flex justify-between items-center text-left transition-all ${
                                isChecked
                                  ? "bg-amber-500/5 border-amber-500/20"
                                  : "bg-gray-50 border-gray-100 hover:bg-white hover:border-gray-300"
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <CheckSquare
                                  className={`h-4 w-4 transition-colors ${isChecked ? "text-amber-500 fill-amber-500/10" : "text-gray-300"}`}
                                />
                                <span className={`text-xs font-semibold ${isChecked ? "line-through text-gray-400" : "text-gray-700"}`}>
                                  {item.item}
                                </span>
                              </span>
                              <span className="text-[9px] bg-gray-100 border px-1.5 py-0.5 rounded text-gray-500 capitalize flex-shrink-0 ml-2">
                                {item.category || "Packing"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-full bg-white rounded-3xl border border-dashed border-gray-200 p-12 text-center flex flex-col items-center justify-center space-y-4">
                <Compass className="h-12 w-12 text-gray-300 animate-spin-slow" />
                <div>
                  <h3 className="font-display font-bold text-lg text-gray-900">Your AI itinerary awaits Ji</h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-sm">
                    Configure your trip profile on the left and tap "Generate AI Itinerary" to summon Travel Chacha's intelligence.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default TripPlannerPage;