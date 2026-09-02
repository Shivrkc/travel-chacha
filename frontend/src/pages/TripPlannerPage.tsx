import { apiFetch } from "../lib/api";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  Activity,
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
  CheckSquare,
  Gem,
  UtensilsCrossed,
  Store,
  PartyPopper,
  HelpCircle,
  TrendingUp,
  Plane,
  AlertTriangle,
  CheckCheck,
  MinusCircle,
} from "lucide-react";
import { Trip } from "../types";

// ── Types ────────────────────────────────────────────────────────────────────

interface CostSummary {
  transport: number;
  hotel: number;
  food: number;
  activities: number;
  attractions: number;
  localTransport: number;
  shoppingOptional: number;
  essentialTotal: number;
  totalWithOptionalShopping: number;
  budgetLimit: number;
  remainingBudget: number;
  budgetStatus: "within_budget" | "near_budget" | "over_budget";
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number | undefined | null): string {
  if (n == null || isNaN(Number(n))) return "—";
  return `₹${Number(n).toLocaleString("en-IN")}`;
}

function BudgetStatusBadge({ status }: { status: string }) {
  if (status === "within_budget")
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-[10px] font-bold">
        <CheckCheck className="h-3 w-3" /> Within Budget
      </span>
    );
  if (status === "near_budget")
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">
        <AlertTriangle className="h-3 w-3" /> Near Budget
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
      <MinusCircle className="h-3 w-3" /> Over Budget
    </span>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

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
  const [activatingPlan, setActivatingPlan] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [generatedTrip, setGeneratedTrip] = useState<any | null>(null);
  const [selectionStage, setSelectionStage] = useState<"selection" | "final">("selection");
  const [generatedProfileKey, setGeneratedProfileKey] = useState("");

  type Tab = "itinerary" | "hotels" | "checklist" | "gems" | "extras" | "costs";
  const [activeTab, setActiveTab] = useState<Tab>("itinerary");
  const [previewChecked, setPreviewChecked] = useState<Set<number>>(new Set());

  // Trip tracking: all selectable prices/items come from generatedTrip (your dataset-backed API).
  type TrackingMode = "automatic" | "manual";
  const [trackingMode, setTrackingMode] = useState<TrackingMode>("automatic");
  const [completedDays, setCompletedDays] = useState<Set<number>>(new Set());
  const [selectedHotels, setSelectedHotels] = useState<Set<string>>(new Set());
  const [selectedFood, setSelectedFood] = useState<Set<string>>(new Set());
  const [selectedActivities, setSelectedActivities] = useState<Set<string>>(new Set());
  const [foodPeopleCount, setFoodPeopleCount] = useState<number>(1);
  const [visitedHiddenGems, setVisitedHiddenGems] = useState<Set<string>>(new Set());

  const currentProfileKey = [
    startingCity,
    destination,
    startDate,
    endDate,
    budget,
    travelStyle,
    groupType,
    transport,
    [...selectedInterests].sort().join(","),
  ].map((value) => String(value ?? "").trim().toLowerCase()).join("|");

  // Tracking belongs to the exact generated trip profile, not the live form.
  // This prevents a previous Goa/Leh selection or itinerary from leaking into
  // a newly edited Manali trip before the user generates it.
  const trackingKey = generatedTrip && generatedProfileKey
    ? `trip_tracking_${generatedProfileKey}`
    : "";
  const stableId = (item: any, prefix: string, index: number) => String(item?.id ?? item?._id ?? item?.slug ?? item?.name ?? item?.foodName ?? `${prefix}_${index}`);

  const toggleStringSet = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, value: string) => {
    setter(prev => {
      const next = new Set(prev);
      next.has(value) ? next.delete(value) : next.add(value);
      return next;
    });
  };

  const selectSingleHotel = (
    id: string,
    hotel?: any
  ) => {
    setSelectedHotels(prev => {
      if (prev.has(id)) {
        return new Set<string>();
      }

      if (hotel && hotelWouldExceedBudget(hotel)) {
        return prev;
      }

      return new Set<string>([id]);
    });
  };

  const toggleActivity = (id: string, activity?: any) => {
    setSelectedActivities(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        return next;
      }
      const tripDayCount = Math.max(1, Number(generatedTrip?.tripSummary?.days ?? 0));
      if (next.size >= tripDayCount) return prev;
      if (activity && activityWouldExceedBudget(activity)) return prev;
      next.add(id);
      return next;
    });
  };

  const toggleFood = (id: string, food?: any) => {
    setSelectedFood(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        return next;
      }
      if (food && foodWouldExceedBudget(food)) return prev;
      next.add(id);
      return next;
    });
  };

  useEffect(() => {
    if (!generatedTrip || !generatedProfileKey) return;
    if (generatedProfileKey === currentProfileKey) return;

    // The user edited the trip profile after generation. The displayed
    // itinerary and all selections are now stale and must not be reused.
    setGeneratedTrip(null);
    setGeneratedProfileKey("");
    setSelectionStage("selection");
    setSelectedHotels(new Set());
    setSelectedFood(new Set());
    setSelectedActivities(new Set());
    setCompletedDays(new Set());
    setVisitedHiddenGems(new Set());
    setPreviewChecked(new Set());
    setSaveError("");
  }, [currentProfileKey, generatedProfileKey, generatedTrip]);

  useEffect(() => {
    if (!generatedTrip || !trackingKey) return;
    try {
      const saved = JSON.parse(localStorage.getItem(trackingKey) || "null");
      if (!saved) return;
      setTrackingMode(saved.trackingMode === "manual" ? "manual" : "automatic");
      setCompletedDays(new Set(saved.completedDays || []));
      const validIds = (items: any[], prefix: string) =>
        new Set((items || []).map((item: any, index: number) => stableId(item, prefix, index)));

      // A fresh selection-stage response must always start with clean choices.
      // Persisted selections are restored only for a final/generated trip, and
      // even then they are validated against that trip's own dataset options.
      if (generatedTrip.selectionStage === "final") {
        const validHotelIds = validIds(generatedTrip.hotelSuggestions || [], "hotel");
        const validFoodIds = validIds(generatedTrip.foodSuggestions || [], "food");
        const validActivityIds = validIds(generatedTrip.activitySuggestions || [], "activity");

        setSelectedHotels(new Set((saved.selectedHotels || []).filter((id: any) => validHotelIds.has(String(id)))));
        setSelectedFood(new Set((saved.selectedFood || []).filter((id: any) => validFoodIds.has(String(id)))));
        setSelectedActivities(new Set((saved.selectedActivities || []).filter((id: any) => validActivityIds.has(String(id)))));
      } else {
        setSelectedHotels(new Set());
        setSelectedFood(new Set());
        setSelectedActivities(new Set());
      }
      setFoodPeopleCount(Math.max(1, Number(saved.foodPeopleCount || 1)));
      setVisitedHiddenGems(new Set(saved.visitedHiddenGems || []));
    } catch { /* ignore invalid old tracking state */ }
  }, [generatedTrip, trackingKey]);

  useEffect(() => {
    if (!generatedTrip || !trackingKey) return;
    localStorage.setItem(trackingKey, JSON.stringify({
      trackingMode,
      completedDays: [...completedDays],
      selectedHotels: [...selectedHotels],
      selectedFood: [...selectedFood],
      selectedActivities: [...selectedActivities],
      foodPeopleCount,
      visitedHiddenGems: [...visitedHiddenGems],
    }));
  }, [generatedTrip, trackingKey, trackingMode, completedDays, selectedHotels, selectedFood, selectedActivities, foodPeopleCount, visitedHiddenGems]);

  useEffect(() => {
    if (!generatedTrip || trackingMode !== "automatic") return;
    const today = new Date(); today.setHours(0,0,0,0);
    const auto = new Set<number>();
    (generatedTrip.itinerary || []).forEach((day: any) => {
      if (!day?.date) return;
      const d = new Date(day.date); if (Number.isNaN(d.getTime())) return;
      d.setHours(0,0,0,0); if (d < today) auto.add(Number(day.day));
    });
    if (auto.size) setCompletedDays(prev => new Set([...prev, ...auto]));
  }, [generatedTrip, trackingMode]);

  const days = Array.isArray(generatedTrip?.itinerary) ? generatedTrip.itinerary : [];
  const totalDays = days.length || Number(generatedTrip?.tripSummary?.days || 0);
  const progress = totalDays ? Math.min(100, Math.round(completedDays.size / totalDays * 100)) : 0;

  /*
   * HOTEL / FOOD SELECTION
   * ----------------------
   * Recommendations are dataset options only. They do not contribute
   * to the trip cost until the user explicitly selects them.
   *
   * One hotel and one restaurant can be selected at a time.
   */
  const selectedHotelCost = (generatedTrip?.hotelSuggestions || []).reduce((sum: number, h: any, i: number) => {
    if (!selectedHotels.has(stableId(h, "hotel", i))) return sum;

    const price = Number(
      h?.price ??
      h?.pricePerNight ??
      h?.price_per_night_inr ??
      0
    );

    const nights = Math.max(
      0,
      Number(generatedTrip?.tripSummary?.nights ?? 0)
    );

    return sum + (
      Number.isFinite(price)
        ? price * nights
        : 0
    );
  }, 0);

  const selectedFoodCost = (generatedTrip?.foodSuggestions || []).reduce((sum: number, f: any, i: number) => {
    if (!selectedFood.has(stableId(f, "food", i))) return sum;

    /*
     * Restaurant recommendation prices are per person in the dataset.
     * We do not invent a group-size multiplier because the form only
     * supplies a group type, not a numeric headcount.
     */
    const price = Number(
      f?.avgCostPerPerson ??
      f?.price ??
      f?.avg_cost_per_person_inr ??
      0
    );

    return sum + (
      Number.isFinite(price)
        ? price * Math.max(1, foodPeopleCount)
        : 0
    );
  }, 0);

  const selectedActivityCost = (generatedTrip?.activitySuggestions || []).reduce((sum: number, a: any, i: number) => {
    if (!selectedActivities.has(stableId(a, "activity", i))) return sum;
    const price = Number(a?.price ?? a?.pricePerPerson ?? a?.price_per_person_inr ?? 0);
    return sum + (Number.isFinite(price) ? Math.max(0, price) : 0);
  }, 0);

  const baseCost =
    generatedTrip?.costSummary as CostSummary | undefined;

  const selectedEssentialTotal = baseCost
    ? Number(baseCost.transport || 0) +
      selectedHotelCost +
      selectedFoodCost +
      selectedActivityCost +
      Number(baseCost.attractions || 0) +
      Number(baseCost.localTransport || 0)
    : 0;

  const selectedBudgetLimit =
    Number(baseCost?.budgetLimit || budget || 0);

  const selectedRemainingBudget =
    selectedBudgetLimit -
    selectedEssentialTotal;

  const selectedBudgetStatus:
    CostSummary["budgetStatus"] =
      selectedRemainingBudget < 0
        ? "over_budget"
        : selectedRemainingBudget <= selectedBudgetLimit * 0.1
          ? "near_budget"
          : "within_budget";

  /*
   * Optional shopping is shown as an estimate only. It is NOT added
   * to the actual budget until a real shopping-selection control is
   * implemented.
   */
  const liveCost = baseCost ? {
    ...baseCost,
    hotel: selectedHotelCost,
    food: selectedFoodCost,
    activities: selectedActivityCost,
    essentialTotal: selectedEssentialTotal,
    totalWithOptionalShopping: selectedEssentialTotal,
    remainingBudget: selectedRemainingBudget,
    budgetStatus: selectedBudgetStatus,
  } : null;

  const liveRemaining =
    liveCost
      ? Number(liveCost.remainingBudget || 0)
      : 0;

  const fixedEssentialCost =
    baseCost
      ? Number(baseCost.transport || 0) +
        Number(baseCost.attractions || 0) +
        Number(baseCost.localTransport || 0)
      : 0;

  const activityWouldExceedBudget = (activity: any) => {
    const activityPrice = Number(activity?.price ?? activity?.pricePerPerson ?? activity?.price_per_person_inr ?? 0);
    return fixedEssentialCost + selectedHotelCost + selectedFoodCost + selectedActivityCost + Math.max(0, activityPrice) > selectedBudgetLimit;
  };

  const hotelWouldExceedBudget = (
    hotel: any
  ) => {
    const hotelPrice = Number(
      hotel?.price ??
      hotel?.pricePerNight ??
      hotel?.price_per_night_inr ??
      0
    );

    const hotelTotal =
      hotelPrice *
      Math.max(
        0,
        Number(
          generatedTrip?.tripSummary?.nights ?? 0
        )
      );

    return (
      fixedEssentialCost +
      selectedActivityCost +
      hotelTotal +
      selectedFoodCost >
      selectedBudgetLimit
    );
  };

  const foodWouldExceedBudget = (
    food: any
  ) => {
    const foodPrice = Number(
      food?.avgCostPerPerson ??
      food?.price ??
      food?.avg_cost_per_person_inr ??
      0
    );

    const totalFoodPrice =
      foodPrice * Math.max(1, foodPeopleCount);

    return (
      fixedEssentialCost +
      selectedActivityCost +
      selectedHotelCost +
      totalFoodPrice >
      selectedBudgetLimit
    );
  };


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
    setSaveError("");
    setGeneratedTrip(null);
    setGeneratedProfileKey("");
    setSelectionStage("selection");
    setActiveTab("hotels");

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
          selectionMode: "selection",
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setGeneratedTrip(data);
        setGeneratedProfileKey(currentProfileKey);
        setSelectionStage("selection");
        setPreviewChecked(new Set());
        setCompletedDays(new Set());
        setSelectedHotels(new Set());
        setSelectedFood(new Set());
        setSelectedActivities(new Set());
        setFoodPeopleCount(1);
        setVisitedHiddenGems(new Set());
        setTrackingMode("automatic");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFinalItinerary = async () => {
    if (!generatedTrip || loading) return;

    if (selectedHotels.size !== 1) {
      setSaveError("Please select exactly one hotel before generating your final itinerary.");
      return;
    }

    setSaveError("");
    setLoading(true);

    const destObj = destinationsList.find((d) => d.id === destination);
    const destName = destObj ? destObj.name : destinationName;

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
          selectionMode: "final",
          selectedHotelIds: [...selectedHotels].filter((id) =>
            (generatedTrip.hotelSuggestions || []).some((item: any, index: number) => stableId(item, "hotel", index) === id)
          ),
          selectedFoodIds: [...selectedFood].filter((id) =>
            (generatedTrip.foodSuggestions || []).some((item: any, index: number) => stableId(item, "food", index) === id)
          ),
          selectedActivityIds: [...selectedActivities].filter((id) =>
            (generatedTrip.activitySuggestions || []).some((item: any, index: number) => stableId(item, "activity", index) === id)
          ),
          foodPeopleCount,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setSaveError(data?.error || `Unable to build the final itinerary (${res.status}).`);
        return;
      }

      setGeneratedTrip(data);
      setGeneratedProfileKey(currentProfileKey);
      setSelectionStage("final");
      setActiveTab("itinerary");
      setCompletedDays(new Set());
      setVisitedHiddenGems(new Set());
      setTrackingMode("automatic");
    } catch (err) {
      console.error("Failed to generate final itinerary:", err);
      setSaveError("Unable to build the final itinerary. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTrip = async () => {
    if (!generatedTrip || activatingPlan || selectionStage !== "final") return;

    setSaveError("");

    const token = localStorage.getItem("chacha_token");
    if (!token) {
      setSaveError("Please log in to activate your trip plan.");
      return;
    }

    setActivatingPlan(true);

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
        // Keep the user's selected transport mode for existing app logic.
        transport,
        // Preserve the complete generated transport object separately so the
        // Dashboard can show the same route/cost details as the Planner.
        transportDetails: generatedTrip.transport || null,
        tripSummary: generatedTrip.tripSummary || null,
        itinerary: generatedTrip.itinerary || [],
        // Save the complete dataset-backed recommendation objects instead of
        // reducing them to a smaller shape.
        hotelSuggestions: generatedTrip.hotelSuggestions || [],
        foodSuggestions: generatedTrip.foodSuggestions || [],
        activitySuggestions: generatedTrip.activitySuggestions || [],
        selectedHotelIds: [...selectedHotels],
        selectedFoodIds: [...selectedFood],
        selectedActivityIds: [...selectedActivities],
        foodPeopleCount,
        localFood: generatedTrip.localFood || [],
        hiddenGems: generatedTrip.hiddenGems || [],
        shoppingGuide: generatedTrip.shoppingGuide || null,
        festivalInfo: generatedTrip.festivalInfo || [],
        travelTips: generatedTrip.travelTips || [],
        costSummary: liveCost || generatedTrip.costSummary || null,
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
        return;
      }

      let message = `Unable to activate the plan (${res.status}).`;

      try {
        const data = await res.json();
        if (data?.message) message = data.message;
        else if (data?.error) message = data.error;
      } catch {
        // Keep the status-based message when the server does not return JSON.
      }

      if (res.status === 401) {
        message = "Your login session is missing or expired. Please log in again.";
      }

      setSaveError(message);
    } catch (err) {
      console.error("Failed to activate trip plan:", err);
      setSaveError("Unable to activate the plan. Please check your connection and try again.");
    } finally {
      setActivatingPlan(false);
    }
  };

  const TABS: { key: Tab; label: string }[] = [
    { key: "itinerary", label: "Itinerary" },
    { key: "hotels", label: "Hotels & Food" },
    { key: "checklist", label: "Packing" },
    { key: "gems", label: "Hidden Gems" },
    { key: "extras", label: "Tips & More" },
    { key: "costs", label: "Cost Summary" },
  ];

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
              <div className="bg-white rounded-3xl border border-gray-150 overflow-hidden shadow-sm flex flex-col min-h-[500px]">
                {/* Result header */}
                <div className="bg-gray-900 text-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <span className="text-[9px] bg-amber-500 text-white font-extrabold px-2 py-0.5 rounded-full uppercase tracking-widest font-mono">
                      {selectionStage === "selection" ? "Choose Your Trip" : "Generated Master Plan"}
                    </span>
                    <h3 className="font-display font-extrabold text-xl mt-1.5 capitalize">
                      {selectionStage === "selection"
                        ? `Personalize ${startingCity} to ${destinationName}`
                        : `${startingCity} to ${destinationName} Itinerary`}
                    </h3>
                    {generatedTrip.tripSummary && (
                      <p className="text-gray-400 text-[11px] mt-0.5">
                        {generatedTrip.tripSummary.days} days · {generatedTrip.tripSummary.nights} nights · {travelStyle} · {groupType}
                      </p>
                    )}
                  </div>
                  {selectionStage === "final" && (
                    <button
                      type="button"
                      onClick={handleSaveTrip}
                      disabled={activatingPlan}
                      className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed rounded-xl text-xs font-bold shadow-lg shadow-rose-500/10 hover:scale-[1.02] disabled:hover:scale-100 transition-transform flex items-center space-x-1"
                    >
                      {activatingPlan ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Activating Plan...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4" />
                          <span>Activate Plan</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {saveError && (
                  <div className="px-6 py-2.5 bg-red-50 border-b border-red-100 text-red-600 text-[11px] font-semibold">
                    {saveError}
                  </div>
                )}

                {/* Transport banner */}
                {generatedTrip.transport && (
                  <div className={`px-6 py-3 flex items-center gap-3 text-xs border-b ${generatedTrip.transport.available ? "bg-sky-50 border-sky-100" : "bg-gray-50 border-gray-100"}`}>
                    <Plane className={`h-4 w-4 flex-shrink-0 ${generatedTrip.transport.available ? "text-sky-500" : "text-gray-400"}`} />
                    <div className="flex-1 min-w-0">
                      <span className="font-bold text-gray-700">{generatedTrip.transport.from} → {generatedTrip.transport.to}</span>
                      <span className="mx-2 text-gray-400">·</span>
                      <span className="text-gray-600">{generatedTrip.transport.mode}</span>
                      {generatedTrip.transport.travelTime && (
                        <span className="mx-2 text-gray-400">· {generatedTrip.transport.travelTime}</span>
                      )}
                    </div>
                    {generatedTrip.transport.available ? (
                      <span className="font-bold text-sky-700 font-mono whitespace-nowrap">
                        Est. {fmt(generatedTrip.transport.estimatedCost)}
                        <span className="ml-1 text-[9px] bg-sky-100 text-sky-600 px-1.5 py-0.5 rounded font-sans">dataset estimate</span>
                      </span>
                    ) : (
                      <span className="text-gray-400 italic text-[10px]">Route not in dataset</span>
                    )}
                  </div>
                )}

                {selectionStage === "final" && (
                <>
                {/* Trip tracking */}
                <div className="px-6 py-4 border-b border-gray-100 bg-white">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 text-amber-500" />
                      <div><p className="text-xs font-bold text-gray-800">Trip Progress</p><p className="text-[10px] text-gray-400">{completedDays.size} of {totalDays} days completed</p></div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex rounded-lg bg-gray-100 p-0.5">
                        {(["automatic","manual"] as TrackingMode[]).map(mode => <button key={mode} type="button" onClick={()=>setTrackingMode(mode)} className={`px-2.5 py-1.5 rounded-md text-[9px] font-bold capitalize transition-all ${trackingMode===mode ? "bg-white text-amber-600 shadow-sm" : "text-gray-400"}`}>{mode}</button>)}
                      </div><span className="font-mono text-xs font-extrabold text-amber-600">{progress}%</span>
                    </div>
                  </div>
                  <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-amber-400 to-rose-500 rounded-full transition-all duration-700" style={{width:`${progress}%`}} /></div>
                </div>
                </>
                )}

                {selectionStage === "final" && (
                <div className="flex border-b border-gray-100 overflow-x-auto">
                  {TABS.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex-shrink-0 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${
                        activeTab === tab.key
                          ? "border-amber-500 text-amber-600"
                          : "border-transparent text-gray-400 hover:text-gray-600"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                )}

                {/* Tab Contents */}
                <div className="flex-1 p-6 overflow-y-auto">

                  {/* ── ITINERARY TAB ── */}
                  {selectionStage === "final" && activeTab === "itinerary" && (
                    <div className="space-y-4">
                      {generatedTrip.itinerary.map((day: any) => (
                        <div key={day.day} className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                          <div className="flex items-center space-x-2 border-b border-gray-200/50 pb-2 mb-3">
                            <span className="text-[10px] bg-amber-500 text-white font-bold px-1.5 py-0.5 rounded font-mono">
                              DAY {day.day}
                            </span>
                            <span className="text-xs font-bold text-gray-800">{day.title}</span>
                             <button type="button" onClick={() => setCompletedDays(prev => { const next = new Set(prev); const n = Number(day.day); next.has(n) ? next.delete(n) : next.add(n); return next; })} className={`ml-auto flex items-center gap-1 px-2 py-1 rounded-lg text-[9px] font-bold transition-all ${completedDays.has(Number(day.day)) ? "bg-green-500 text-white" : "bg-white border border-gray-200 text-gray-500 hover:text-amber-600"}`}>
                               <CheckCircle className="h-3 w-3" /> {completedDays.has(Number(day.day)) ? "Completed" : "Mark Complete"}
                             </button>
                          </div>
                          <div className="space-y-3">
                            {day.schedule.map((slot: any, idx: number) => (
                              <div key={idx} className="flex justify-between items-start text-xs border-l-2 border-amber-300 pl-3.5 py-0.5">
                                <div className="space-y-0.5">
                                  <p className="font-mono text-[10px] text-gray-400">{slot.time}</p>
                                  <p className="font-semibold text-gray-700">{slot.activity}</p>
                                  {slot.type && (
                                    <span className="text-[9px] text-gray-400 capitalize bg-gray-100 px-1.5 py-0.5 rounded">
                                      {slot.type}
                                    </span>
                                  )}
                                </div>
                                {slot.type?.toLowerCase() === "travel" && Number(slot.cost ?? 0) <= 0 ? (
                                  <span className="text-gray-400 font-mono text-[10px] whitespace-nowrap ml-2">
                                    Price unavailable
                                  </span>
                                ) : slot.cost > 0 ? (
                                  <span className="text-amber-600 font-bold font-mono text-[11px] whitespace-nowrap ml-2">
                                    {fmt(slot.cost)}
                                  </span>
                                ) : (
                                  <span className="text-gray-400 font-mono text-[10px] whitespace-nowrap ml-2">Free</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* ── HOTELS & FOOD TAB ── */}
                  {activeTab === "hotels" && (
                    <div className="space-y-6">
                      {/* Hotels */}
                      <div className="space-y-3">
                        <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-amber-500" />
                          <span>Suggested Lodging</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {generatedTrip.hotelSuggestions.map((h: any, idx: number) => {
                            const id = stableId(h, "hotel", idx);
                            const selected = selectedHotels.has(id);

                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => selectSingleHotel(id, h)}
                                disabled={!selected && hotelWouldExceedBudget(h)}
                                className={`relative w-full bg-gray-50 rounded-2xl p-4 border text-left transition-all ${
                                  selected
                                    ? "border-amber-500 ring-2 ring-amber-100 bg-amber-50/40"
                                    : hotelWouldExceedBudget(h)
                                      ? "border-gray-100 bg-gray-100 opacity-60 cursor-not-allowed"
                                      : "border-gray-100 hover:border-amber-300 hover:bg-white"
                                }`}
                              >
                                <span
                                  className={`absolute top-3 right-3 h-6 w-6 rounded-full border flex items-center justify-center ${
                                    selected
                                      ? "bg-amber-500 border-amber-500 text-white"
                                      : "bg-white border-gray-300 text-transparent"
                                  }`}
                                >
                                  <CheckCheck className="h-4 w-4" />
                                </span>

                                <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider pr-8">
                                  {h.type || "Accommodation"}
                                </p>

                                <h5 className="font-semibold text-sm text-gray-900 mt-1 pr-8">
                                  {h.name}
                                </h5>

                                {h.rating > 0 && (
                                  <p className="text-[10px] text-yellow-500 font-bold mt-0.5">
                                    ★ {h.rating}
                                  </p>
                                )}

                                <p className="font-mono text-xs text-gray-500 mt-2 font-bold">
                                  {fmt(
                                    h.price ??
                                    h.pricePerNight ??
                                    h.price_per_night_inr
                                  )}/night
                                </p>

                                {h.amenities && (
                                  <p className="text-[10px] text-gray-400 mt-1 line-clamp-2">
                                    {h.amenities}
                                  </p>
                                )}

                                <p className={`text-[9px] mt-2 font-bold ${
                                  selected
                                    ? "text-amber-600"
                                    : "text-gray-400"
                                }`}>
                                  {selected
                                    ? `Selected · ${fmt(
                                        Number(
                                          h.price ??
                                          h.pricePerNight ??
                                          h.price_per_night_inr ??
                                          0
                                        ) *
                                        Math.max(
                                          0,
                                          Number(
                                            generatedTrip?.tripSummary?.nights ?? 0
                                          )
                                        )
                                      )} for ${generatedTrip?.tripSummary?.nights ?? 0} nights`
                                    : hotelWouldExceedBudget(h)
                                      ? "Exceeds remaining budget"
                                      : "Tap to select"}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Activities */}
                      <div className="space-y-3">
                        <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                          <Activity className="h-4 w-4 text-blue-500" />
                          <span>Activities & Experiences</span>
                        </h4>
                        <p className="text-[10px] text-gray-500">Select any activities you actually want. Only selected activities are counted in your estimate.</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {(generatedTrip.activitySuggestions || []).map((a: any, idx: number) => {
                            const id = stableId(a, "activity", idx);
                            const selected = selectedActivities.has(id);
                            const price = Number(a?.price ?? a?.pricePerPerson ?? a?.price_per_person_inr ?? 0);
                            const blocked = !selected && activityWouldExceedBudget(a);
                            return (
                              <button key={id} type="button" onClick={() => toggleActivity(id, a)} disabled={blocked}
                                className={`relative w-full bg-gray-50 rounded-2xl p-4 border text-left transition-all ${selected ? "border-blue-500 ring-2 ring-blue-100 bg-blue-50/30" : blocked ? "border-gray-100 bg-gray-100 opacity-60 cursor-not-allowed" : "border-gray-100 hover:border-blue-300 hover:bg-white"}`}>
                                <span className={`absolute top-3 right-3 h-6 w-6 rounded-full border flex items-center justify-center ${selected ? "bg-blue-500 border-blue-500 text-white" : "bg-white border-gray-300 text-transparent"}`}>
                                  <CheckCheck className="h-4 w-4" />
                                </span>
                                <p className="text-[10px] text-blue-600 font-bold uppercase tracking-wider pr-8">{a.category || "Activity"}</p>
                                <h5 className="font-semibold text-sm text-gray-900 mt-1 pr-8">{a.name}</h5>
                                {a.rating > 0 && <p className="text-[10px] text-yellow-500 font-bold mt-0.5">★ {a.rating}</p>}
                                {a.description && <p className="text-[10px] text-gray-500 mt-1 line-clamp-2">{a.description}</p>}
                                <p className="font-mono text-xs text-gray-500 mt-2 font-bold">{price > 0 ? `${fmt(price)} / person` : "Price unavailable"}</p>
                                {a.duration > 0 && <p className="text-[9px] text-gray-400 mt-1">Duration: {a.duration} hrs</p>}
                                <p className={`text-[9px] mt-2 font-bold ${selected ? "text-blue-600" : "text-gray-400"}`}>
                                  {selected ? `Selected · ${fmt(price)} counted` : blocked ? "Exceeds remaining budget" : "Tap to select"}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Restaurants */}
                      <div className="space-y-3">
                        <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                          <Utensils className="h-4 w-4 text-rose-500" />
                          <span>Restaurant Recommendations</span>
                        </h4>
                        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 space-y-2">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <p className="text-xs font-bold text-gray-800">How many people are dining?</p>
                              <p className="text-[10px] text-gray-500 mt-0.5">
                                Restaurant prices are calculated per person.
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={1}
                                max={50}
                                value={foodPeopleCount}
                                onChange={(e) => {
                                  const value = Math.max(1, Math.min(50, Number(e.target.value) || 1));
                                  setFoodPeopleCount(value);
                                }}
                                className="w-20 rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm font-bold text-gray-800 text-center outline-none focus:ring-2 focus:ring-rose-200"
                                aria-label="Number of people dining"
                              />
                              <span className="text-xs text-gray-500">people</span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {generatedTrip.foodSuggestions.map((f: any, idx: number) => {
                            const id = stableId(f, "food", idx);
                            const selected = selectedFood.has(id);

                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => toggleFood(id, f)}
                                disabled={!selected && foodWouldExceedBudget(f)}
                                className={`relative w-full bg-gray-50 rounded-2xl p-4 border text-left transition-all ${
                                  selected
                                    ? "border-rose-500 ring-2 ring-rose-100 bg-rose-50/30"
                                    : foodWouldExceedBudget(f)
                                      ? "border-gray-100 bg-gray-100 opacity-60 cursor-not-allowed"
                                      : "border-gray-100 hover:border-rose-300 hover:bg-white"
                                }`}
                              >
                                <span
                                  className={`absolute top-3 right-3 h-6 w-6 rounded-full border flex items-center justify-center ${
                                    selected
                                      ? "bg-rose-500 border-rose-500 text-white"
                                      : "bg-white border-gray-300 text-transparent"
                                  }`}
                                >
                                  <CheckCheck className="h-4 w-4" />
                                </span>

                                <div className="flex justify-between items-start pr-8">
                                  <h5 className="font-semibold text-xs text-gray-900">
                                    {f.name}
                                  </h5>
                                  {f.rating > 0 && (
                                    <span className="text-[10px] bg-amber-50 text-amber-600 font-bold px-1.5 py-0.5 rounded">
                                      ★ {f.rating}
                                    </span>
                                  )}
                                </div>

                                <p className="text-[10px] text-gray-500 mt-1 capitalize">
                                  Cuisine: {f.cuisine}
                                </p>

                                {(f.avgCostPerPerson ?? f.price ?? f.avg_cost_per_person_inr) > 0 && (
                                  <div className="mt-1 space-y-0.5">
                                    <p className="font-mono text-[10px] text-gray-400">
                                      Avg {fmt(
                                        f.avgCostPerPerson ??
                                        f.price ??
                                        f.avg_cost_per_person_inr
                                      )}/person
                                    </p>
                                    {selected && (
                                      <p className="font-mono text-[10px] text-rose-600 font-bold">
                                        Total {fmt(
                                          Number(
                                            f.avgCostPerPerson ??
                                            f.price ??
                                            f.avg_cost_per_person_inr ??
                                            0
                                          ) * Math.max(1, foodPeopleCount)
                                        )} for {foodPeopleCount} {foodPeopleCount === 1 ? "person" : "people"}
                                      </p>
                                    )}
                                  </div>
                                )}

                                {f.mustTry && (
                                  <p className="text-[10px] text-rose-500 mt-1 font-semibold">
                                    Must try: {f.mustTry}
                                  </p>
                                )}

                                <p className={`text-[9px] mt-2 font-bold ${
                                  selected
                                    ? "text-rose-600"
                                    : "text-gray-400"
                                }`}>
                                  {selected
                                    ? "Selected · counted in cost"
                                    : foodWouldExceedBudget(f)
                                      ? "Exceeds remaining budget"
                                      : "Tap to select"}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="bg-gray-900 text-white rounded-2xl p-4 flex justify-between items-center gap-4">
                        <div>
                          <p className="text-[10px] uppercase tracking-widest font-bold text-gray-400">
                            Actual Selected Cost
                          </p>
                          <p className="text-[9px] text-gray-500 mt-1">
                            Hotel, activities and food are counted only after you select them.
                          </p>
                        </div>

                        <div className="flex gap-4 text-right">
                          <div>
                            <p className="text-[9px] text-gray-500">Hotel</p>
                            <p className="font-mono font-bold text-sm">
                              {fmt(selectedHotelCost)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[9px] text-gray-500">Activities</p>
                            <p className="font-mono font-bold text-sm">
                              {fmt(selectedActivityCost)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[9px] text-gray-500">Food</p>
                            <p className="font-mono font-bold text-sm">
                              {fmt(selectedFoodCost)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {selectionStage === "selection" && (
                        <div className="mt-2 bg-gray-900 text-white rounded-2xl p-5 border border-gray-800">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                              <p className="text-sm font-extrabold">Your choices are ready?</p>
                              <p className="text-[10px] text-gray-400 mt-1 max-w-xl">
                                Chacha will now build the real day-by-day itinerary using only your selected hotel, restaurants and paid activities, then fill the remaining time with verified free places.
                              </p>
                              <p className="text-[10px] text-gray-500 mt-2">
                                {selectedHotels.size} hotel · {selectedFood.size} restaurant{selectedFood.size === 1 ? "" : "s"} · {selectedActivities.size} paid activit{selectedActivities.size === 1 ? "y" : "ies"}
                                {selectedActivities.size >= Math.max(1, Number(generatedTrip?.tripSummary?.days ?? 1)) ? " · activity limit reached" : ""}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={handleGenerateFinalItinerary}
                              disabled={loading || selectedHotels.size !== 1}
                              className="flex-shrink-0 px-5 py-3 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 disabled:from-gray-500 disabled:to-gray-600 disabled:cursor-not-allowed rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg"
                            >
                              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                              {loading ? "Building itinerary..." : "Generate Final Itinerary"}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Local Food */}
                      {generatedTrip.localFood && generatedTrip.localFood.length > 0 && (
                        <div className="space-y-3">
                          <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                            <UtensilsCrossed className="h-4 w-4 text-orange-500" />
                            <span>Local Food To Try</span>
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {generatedTrip.localFood.map((lf: any, idx: number) => (
                              <div key={idx} className="bg-orange-50/50 rounded-xl p-3 border border-orange-100">
                                <div className="flex items-center justify-between mb-1">
                                  <p className="font-bold text-xs text-gray-800">{lf.foodName}</p>
                                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${lf.type === "street_food" ? "bg-orange-100 text-orange-600" : "bg-amber-100 text-amber-700"}`}>
                                    {lf.type === "street_food" ? "Street Food" : "Traditional"}
                                  </span>
                                </div>
                                {lf.where && <p className="text-[10px] text-gray-500">{lf.where}</p>}
                                {lf.description && <p className="text-[10px] text-gray-500 mt-0.5 line-clamp-2">{lf.description}</p>}
                                {lf.estimatedCost > 0 && <p className="font-mono text-[10px] text-amber-600 font-bold mt-1">{fmt(lf.estimatedCost)}</p>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── PACKING CHECKLIST TAB ── */}
                  {selectionStage === "final" && activeTab === "checklist" && (
                    <div className="space-y-3">
                      <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                        <ShoppingBag className="h-4 w-4 text-amber-500" />
                        <span>Chacha's Packing List</span>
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

                  {/* ── HIDDEN GEMS TAB ── */}
                  {selectionStage === "final" && activeTab === "gems" && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between"><div><h4 className="font-display font-bold text-sm text-gray-800 flex items-center gap-1.5"><Gem className="h-5 w-5 text-purple-500" />Hidden Gems</h4><p className="text-[10px] text-gray-400 mt-1">Only hidden gems from your destination dataset.</p></div><span className="text-[9px] bg-purple-50 text-purple-600 px-2 py-1 rounded-full font-bold">{visitedHiddenGems.size}/{(generatedTrip.hiddenGems||[]).length} visited</span></div>
                      {(generatedTrip.hiddenGems||[]).map((g:any,idx:number)=>{ const id=stableId(g,"gem",idx); const visited=visitedHiddenGems.has(id); return <button type="button" key={id} onClick={()=>toggleStringSet(setVisitedHiddenGems,id)} className={`w-full text-left rounded-2xl p-4 border transition-all ${visited ? "bg-purple-100 border-purple-300" : "bg-purple-50/50 border-purple-100 hover:bg-white"}`}><div className="flex justify-between gap-3"><div><div className="flex gap-2 mb-1"><span className="text-[9px] bg-purple-100 text-purple-600 font-bold px-2 py-0.5 rounded-full">HIDDEN GEM</span>{visited&&<span className="text-[9px] bg-green-100 text-green-600 font-bold px-2 py-0.5 rounded-full">VISITED</span>}</div><h5 className="font-bold text-sm text-gray-800">{g.name}</h5>{g.description&&<p className="text-[11px] text-gray-600 mt-1">{g.description}</p>}<div className="flex gap-3 mt-2">{g.bestTime&&<span className="text-[10px] text-gray-400">Best time: {g.bestTime}</span>}{g.approximateCost&&<span className="text-[10px] font-mono text-amber-600 font-semibold">{g.approximateCost}</span>}</div></div><CheckCircle className={`h-5 w-5 flex-shrink-0 ${visited?"text-purple-500":"text-purple-200"}`} /></div></button> })}
                    </div>
                  )}

                  {/* ── EXTRAS TAB — Shopping, Festivals, FAQs ── */}
                  {selectionStage === "final" && activeTab === "extras" && (
                    <div className="space-y-6">
                      {/* Shopping */}
                      {generatedTrip.shoppingGuide && generatedTrip.shoppingGuide.recommended && generatedTrip.shoppingGuide.recommended.length > 0 && (
                        <div className="space-y-3">
                          <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                            <Store className="h-4 w-4 text-emerald-500" />
                            <span>Shopping Guide</span>
                            <span className="text-[9px] bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full font-bold">OPTIONAL</span>
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {generatedTrip.shoppingGuide.recommended.map((m: any, idx: number) => (
                              <div key={idx} className="bg-emerald-50/50 rounded-xl p-3 border border-emerald-100">
                                <p className="font-bold text-xs text-gray-800">{m.name}</p>
                                <p className="text-[10px] text-emerald-600 font-semibold">{m.type}</p>
                                {m.day && m.timings && <p className="text-[10px] text-gray-500 mt-0.5">{m.day} · {m.timings}</p>}
                                {m.bestFor && <p className="text-[10px] text-gray-500 mt-1">{m.bestFor}</p>}
                              </div>
                            ))}
                          </div>
                          {generatedTrip.shoppingGuide.bestBuys && generatedTrip.shoppingGuide.bestBuys.length > 0 && (
                            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 mt-2">
                              <p className="text-[10px] font-bold text-gray-600 mb-2">Best Buys:</p>
                              <div className="flex flex-wrap gap-1.5">
                                {generatedTrip.shoppingGuide.bestBuys.map((b: string, i: number) => (
                                  <span key={i} className="text-[10px] bg-white border border-gray-200 px-2 py-0.5 rounded text-gray-600">{b}</span>
                                ))}
                              </div>
                            </div>
                          )}
                          {generatedTrip.shoppingGuide.estimatedBudget > 0 && (
                            <p className="text-[11px] text-gray-500 mt-1">
                              Optional shopping budget: <span className="font-mono font-bold text-emerald-600">{fmt(generatedTrip.shoppingGuide.estimatedBudget)}</span> (not included in essential cost)
                            </p>
                          )}
                        </div>
                      )}

                      {/* Festivals */}
                      <div className="space-y-3">
                        <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                          <PartyPopper className="h-4 w-4 text-pink-500" />
                          <span>Festivals During Your Trip</span>
                        </h4>
                        {generatedTrip.festivalInfo && generatedTrip.festivalInfo.length > 0 ? (
                          <div className="space-y-3">
                            {generatedTrip.festivalInfo.map((f: any, idx: number) => (
                              <div key={idx} className="bg-pink-50/50 rounded-xl p-3 border border-pink-100">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-bold text-sm text-gray-800">{f.name}</span>
                                  {f.isPublicHoliday && (
                                    <span className="text-[9px] bg-pink-100 text-pink-600 px-1.5 py-0.5 rounded font-bold">Public Holiday</span>
                                  )}
                                </div>
                                <p className="text-[10px] text-gray-500">{f.month} {f.duration && `· ${f.duration}`}</p>
                                {f.description && <p className="text-[11px] text-gray-600 mt-1">{f.description}</p>}
                                {f.touristImpact && <p className="text-[10px] text-amber-600 font-semibold mt-1">Impact: {f.touristImpact}</p>}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-gray-400 italic bg-gray-50 rounded-xl p-3 border border-dashed border-gray-200">
                            No major festivals in the dataset during your selected travel dates.
                          </p>
                        )}
                      </div>

                      {/* Travel Tips / FAQs */}
                      {generatedTrip.travelTips && generatedTrip.travelTips.length > 0 && (
                        <div className="space-y-3">
                          <h4 className="font-display font-bold text-xs text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                            <HelpCircle className="h-4 w-4 text-sky-500" />
                            <span>Travel Tips & FAQs</span>
                          </h4>
                          <div className="space-y-2">
                            {generatedTrip.travelTips.map((tip: any, idx: number) => (
                              <details key={idx} className="bg-sky-50/50 rounded-xl border border-sky-100 group">
                                <summary className="p-3 cursor-pointer text-xs font-semibold text-gray-700 list-none flex justify-between items-center">
                                  {tip.question}
                                  <ArrowRight className="h-3 w-3 text-gray-400 group-open:rotate-90 transition-transform flex-shrink-0 ml-2" />
                                </summary>
                                <p className="px-3 pb-3 text-[11px] text-gray-600">{tip.answer}</p>
                              </details>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── COST SUMMARY TAB ── */}
                  {selectionStage === "final" && activeTab === "costs" && liveCost && (
                    <div className="space-y-5">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-amber-500" />
                        <h4 className="font-display font-bold text-sm text-gray-800">Trip Cost Summary</h4>
                        <span className="text-[9px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold">Dataset Calculated</span>
                      </div>

                      <p className="text-[10px] text-gray-400">
                        All displayed prices come only from your dataset. No random external prices are used.
                      </p>

                      {/* Cost Breakdown */}
                      <div className="bg-gray-50 rounded-2xl border border-gray-100 overflow-hidden">
                        {[
                          { label: "Transport", key: "transport", icon: "✈️" },
                          { label: "Hotels", key: "hotel", icon: "🏨", note: `(${generatedTrip.tripSummary?.nights ?? 0} nights)` },
                          { label: "Food", key: "food", icon: "🍽️" },
                          { label: "Activities", key: "activities", icon: "🏄" },
                          { label: "Attractions", key: "attractions", icon: "🏛️" },
                          { label: "Local Transport", key: "localTransport", icon: "🛵" },
                        ].map(({ label, key, icon, note }) => {
                          const cost = Number(
                            (liveCost as CostSummary)[key as keyof CostSummary] ?? 0
                          );

                          const isSelectable =
                            key === "hotel" || key === "food";

                          return (
                            <div key={key} className="flex items-center justify-between px-4 py-3 border-b border-gray-100 last:border-0">
                              <span className="text-xs text-gray-600 flex items-center gap-2">
                                <span>{icon}</span>
                                {label}
                                {note && (
                                  <span className="text-gray-400 text-[10px]">
                                    {note}
                                  </span>
                                )}
                              </span>

                              <span className={`font-mono text-xs font-bold ${
                                cost > 0
                                  ? "text-gray-800"
                                  : "text-gray-400"
                              }`}>
                                {cost > 0
                                  ? fmt(cost)
                                  : isSelectable
                                    ? <span className="text-[10px] font-sans font-normal italic">
                                        Not selected
                                      </span>
                                    : fmt(0)}
                              </span>
                            </div>
                          );

                        })}
                      </div>

                      {/* Essential Total */}
                      <div className="bg-amber-500 text-white rounded-2xl p-4 flex justify-between items-center">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Essential Trip Cost</p>
                          <p className="text-[11px] opacity-70 mt-0.5">Transport + Hotels + Food + Activities + Attractions + Local Transport</p>
                        </div>
                        <p className="font-mono font-extrabold text-xl">{fmt(liveCost.essentialTotal)}</p>
                      </div>

                      {/* Optional Shopping */}
                      <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100 flex justify-between items-center">
                        <div>
                          <p className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                            Optional Shopping
                            <span className="text-[9px] bg-emerald-100 px-1.5 py-0.5 rounded">NOT essential</span>
                          </p>
                          <p className="text-[10px] text-emerald-600 mt-0.5">Add only if you plan to shop</p>
                        </div>
                        <p className="font-mono font-bold text-emerald-700">{fmt(liveCost.shoppingOptional)}</p>
                      </div>

                      {/* Current actual total */}
                      <div className="bg-gray-900 text-white rounded-2xl p-4 flex justify-between items-center">
                        <div>
                          <p className="text-xs font-bold opacity-80">Current Trip Total</p>
                          <p className="text-[9px] text-gray-400 mt-0.5">
                            Optional shopping is not included.
                          </p>
                        </div>
                        <p className="font-mono font-extrabold text-lg">
                          {fmt(liveCost.essentialTotal)}
                        </p>
                      </div>

                      {/* Budget vs Actual */}
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 text-center">
                          <p className="text-[10px] text-gray-500 font-bold uppercase">Your Budget</p>
                          <p className="font-mono font-bold text-sm text-gray-800 mt-1">{fmt(liveCost.budgetLimit)}</p>
                        </div>
                        <div className={`rounded-xl p-3 border text-center ${liveRemaining >= 0 ? "bg-green-50 border-green-100" : "bg-red-50 border-red-100"}`}>
                          <p className="text-[10px] text-gray-500 font-bold uppercase">
                            {liveRemaining >= 0 ? "Remaining" : "Over By"}
                          </p>
                          <p className={`font-mono font-bold text-sm mt-1 ${generatedTrip.costSummary.remainingBudget >= 0 ? "text-green-700" : "text-red-700"}`}>
                            {fmt(Math.abs(liveRemaining))}
                          </p>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 text-center flex flex-col items-center justify-center">
                          <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">Status</p>
                          <BudgetStatusBadge status={liveRemaining < 0 ? "over_budget" : liveRemaining <= Number(liveCost.budgetLimit || 0) * 0.1 ? "near_budget" : "within_budget"} />
                        </div>
                      </div>

                      {liveRemaining < 0 && (
                        <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-[11px] text-red-600">
                          <p className="font-bold mb-1">Budget Exceeded — Chacha Suggests:</p>
                          <ul className="space-y-0.5 list-disc list-inside">
                            <li>Consider budget-category hotels from the Hotels tab</li>
                            <li>Skip optional shopping entirely</li>
                            <li>Choose train or bus instead of flight</li>
                            <li>Reduce trip duration by 1–2 days</li>
                          </ul>
                        </div>
                      )}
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
