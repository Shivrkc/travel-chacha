import { Response } from "express";
import { groqChat, hasGroqKey } from "../utils/groqClient.js";
import { AuthedRequest } from "../middleware/auth.js";
import { buildAIPromptContext } from "../utils/datasetLoader.js";
import { DatasetService } from "../services/dataset/DatasetService.js";
import { RouteService } from "../services/dataset/RouteService.js";
import { HotelService } from "../services/dataset/HotelService.js";
import { FestivalService } from "../services/dataset/FestivalService.js";
import { FAQService } from "../services/dataset/FAQService.js";
import { HiddenGemService } from "../services/dataset/HiddenGemService.js";
import { LocalFoodService } from "../services/dataset/LocalFoodService.js";
import { ShoppingService } from "../services/dataset/ShoppingService.js";
import { PackingGuideService } from "../services/dataset/PackingGuideService.js";
import { ActivityService } from "../services/dataset/ActivityService.js";
import { DestinationService } from "../services/dataset/DestinationService.js";
import { RestaurantService } from "../services/dataset/RestaurantService.js";

const TRIP_MODEL = "llama-3.3-70b-versatile";
const CHAT_MODEL = "llama-3.1-8b-instant";

// ── Cache ────────────────────────────────────────────────────────────────────
const tripCache = new Map<string, { data: any; expiresAt: number }>();
const TRIP_CACHE_TTL_MS = 60 * 60 * 1000;

function buildTripCacheKey(body: any): string {
  const { startingCity, destinationId, destinationName, budget, startDate, endDate, travelStyle, groupType, interests, transport } = body;
  return JSON.stringify({
    startingCity, destinationId, destinationName, budget, startDate, endDate,
    travelStyle, groupType,
    interests: [...(interests || [])].sort(),
    transport,
  });
}

function extractJson(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return text;
  return text.slice(start, end + 1);
}

function isCompleteTripPlan(data: any, expectedDays: number): boolean {
  if (!data || typeof data !== "object") return false;
  if (!Array.isArray(data.itinerary) || data.itinerary.length !== expectedDays) return false;
  if (!data.itinerary.every((day: any) => Array.isArray(day?.schedule) && day.schedule.length > 0)) return false;
  if (!Array.isArray(data.hotelSuggestions) || data.hotelSuggestions.length === 0) return false;
  if (!Array.isArray(data.foodSuggestions) || data.foodSuggestions.length === 0) return false;
  if (!Array.isArray(data.packingChecklist) || data.packingChecklist.length === 0) return false;
  return true;
}

// ── Dataset helpers ──────────────────────────────────────────────────────────

function resolveBudgetCategory(budget: number): "budget" | "mid_range" | "luxury" {
  if (budget <= 15000) return "budget";
  if (budget <= 50000) return "mid_range";
  return "luxury";
}

/** Get the midpoint of a route cost estimate for a given transport mode */
function getRouteEstimatedCost(
  routeRecord: any,
  transport: string
): { cost: number | null; available: boolean; note?: string } {
  if (!routeRecord) return { cost: null, available: false };
  const mode = transport.toLowerCase();
  let costData: any = null;
  if (mode.includes("flight") || mode.includes("fly") || mode.includes("air")) {
    costData = routeRecord.flight_cost_estimate;
  } else if (mode.includes("train") || mode.includes("rail")) {
    costData = routeRecord.train_cost_estimate;
  } else if (mode.includes("bus") || mode.includes("volvo")) {
    costData = routeRecord.bus_cost_estimate;
  } else {
    // Try flight first, then train, then bus
    costData = routeRecord.flight_cost_estimate ?? routeRecord.train_cost_estimate ?? routeRecord.bus_cost_estimate;
  }
  if (!costData) return { cost: null, available: false };
  const mid = Math.round(((costData.min ?? 0) + (costData.max ?? 0)) / 2);
  return { cost: mid, available: true, note: costData.note };
}

/** Get relevant festivals overlapping with the trip dates */
function getRelevantFestivals(destinationId: string, startDate: string, endDate: string) {
  const allFestivals = FestivalService.getFestivals(destinationId);
  if (!allFestivals.length) return [];
  // Extract months from date strings
  const start = new Date(startDate);
  const end = new Date(endDate);
  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const tripMonths = new Set<string>();
  const cur = new Date(start);
  while (cur <= end) {
    tripMonths.add(monthNames[cur.getMonth()]);
    cur.setMonth(cur.getMonth() + 1);
  }
  return allFestivals.filter((f: any) => {
    if (!f.month) return false;
    return Array.from(tripMonths).some((m) =>
      f.month.toLowerCase().includes(m.toLowerCase()) ||
      m.toLowerCase().includes(f.month.toLowerCase().substring(0, 3))
    );
  });
}

/** Build a comprehensive dataset context for AI prompt */
function buildEnhancedPromptContext(
  destinationId: string,
  startingCity: string,
  budget: number,
  transport: string,
  startDate: string,
  endDate: string
): string {
  // Use the existing prompt context builder (does NOT include weather by design)
  const baseContext = buildAIPromptContext(destinationId, startingCity, String(budget));

  // Add festival context based on travel dates
  const festivals = getRelevantFestivals(destinationId, startDate, endDate);
  const faqs = FAQService.getFAQs(destinationId, 6);
  const shoppingData = ShoppingService.getShoppingGuide(destinationId);

  const extra: string[] = [];

  if (festivals.length) {
    extra.push(`\nFESTIVALS DURING YOUR TRIP DATES (${startDate} to ${endDate}):`);
    festivals.forEach((f: any) => {
      extra.push(`- ${f.name} (${f.month}): ${(f.description ?? "").substring(0, 120)}`);
    });
  } else {
    extra.push(`\nNo major festivals during ${startDate} to ${endDate} in dataset.`);
  }

  if (faqs.length) {
    extra.push(`\nTRAVEL FAQs FOR THIS DESTINATION:`);
    faqs.slice(0, 5).forEach((f: any) => {
      const q = f.q ?? f.question ?? "";
      const a = f.a ?? f.answer ?? "";
      if (q) extra.push(`- Q: ${q}\n  A: ${a.substring(0, 120)}`);
    });
  }

  if (shoppingData) {
    const s = shoppingData as any;
    extra.push(`\nSHOPPING GUIDE:`);
    if (s.markets?.length) {
      extra.push(`- Markets: ${s.markets.slice(0, 3).map((m: any) => m.name).join(", ")}`);
    }
    if (s.best_buys?.length) {
      extra.push(`- Best Buys: ${(s.best_buys as string[]).slice(0, 4).join(", ")}`);
    }
    const budgetCat = resolveBudgetCategory(budget);
    const shopBudget = (s.suggested_budget_per_day_inr as Record<string,number>)?.[budgetCat] ?? 0;
    if (shopBudget) extra.push(`- Suggested optional shopping budget: ₹${shopBudget}/day`);
  }

  return baseContext + extra.join("\n");
}

// ── Cost Calculator ──────────────────────────────────────────────────────────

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

function calculateCostSummary(
  transportCost: number,
  hotelCostPerNight: number,
  nights: number,
  itinerary: any[],
  shoppingData: any,
  budget: number,
  budgetCategory: "budget" | "mid_range" | "luxury",
  destinationData: any
): CostSummary {
  // Hotel: price × nights (not per person, per room)
  const hotelTotal = hotelCostPerNight * nights;

  // Food & activities from itinerary schedule costs
  let foodTotal = 0;
  let activitiesTotal = 0;
  let attractionsTotal = 0;

  for (const day of itinerary) {
    for (const slot of (day.schedule ?? [])) {
      const cost = Number(slot.cost ?? 0);
      const type = (slot.type ?? "").toLowerCase();
      if (type === "food") foodTotal += cost;
      else if (type === "activity") activitiesTotal += cost;
      else if (type === "sightseeing" || type === "attraction") attractionsTotal += cost;
    }
  }

  // Local transport from destination daily costs
  const dc = destinationData?.daily_costs?.[budgetCategory] ?? {};
  const localTransportPerDay = Number(dc.local_transport_per_day ?? 0);
  const totalDays = itinerary.length;
  const localTransportTotal = localTransportPerDay * totalDays;

  // Shopping (OPTIONAL)
  let shoppingOptional = 0;
  if (shoppingData) {
    const shopBudgetPerDay = (shoppingData.suggested_budget_per_day_inr as Record<string,number>)?.[budgetCategory] ?? 0;
    shoppingOptional = Number(shopBudgetPerDay) * totalDays;
  }

  const essentialTotal = transportCost + hotelTotal + foodTotal + activitiesTotal + attractionsTotal + localTransportTotal;
  const totalWithOptionalShopping = essentialTotal + shoppingOptional;
  const remainingBudget = budget - essentialTotal;

  let budgetStatus: CostSummary["budgetStatus"] = "within_budget";
  const ratioUsed = essentialTotal / budget;
  if (ratioUsed > 1) budgetStatus = "over_budget";
  else if (ratioUsed > 0.9) budgetStatus = "near_budget";

  return {
    transport: transportCost,
    hotel: hotelTotal,
    food: foodTotal,
    activities: activitiesTotal,
    attractions: attractionsTotal,
    localTransport: localTransportTotal,
    shoppingOptional,
    essentialTotal,
    totalWithOptionalShopping,
    budgetLimit: budget,
    remainingBudget,
    budgetStatus,
  };
}

// ── Enrich AI response with dataset sections ─────────────────────────────────

function enrichWithDatasets(
  parsedData: any,
  destinationId: string,
  startingCity: string,
  budget: number,
  transport: string,
  startDate: string,
  endDate: string,
  travelStyle: string,
  groupType: string,
  totalDays: number,
  nights: number
): any {
  const budgetCategory = resolveBudgetCategory(budget);
  const dest = DestinationService.findByIdOrSlug(destinationId);

  // 1. Transport from route_costs.json
  const routeRecord = RouteService.findRoute(startingCity, destinationId);
  const routeCostInfo = getRouteEstimatedCost(routeRecord, transport);
  const transportSection = routeRecord
    ? {
        from: startingCity,
        to: dest?.name ?? destinationId,
        mode: transport,
        estimatedCost: routeCostInfo.cost,
        priceType: "estimated" as const,
        available: routeCostInfo.available,
        note: routeCostInfo.note,
        travelTime: routeRecord.approximate_travel_time,
      }
    : {
        from: startingCity,
        to: dest?.name ?? destinationId,
        mode: transport,
        available: false,
        estimatedCost: 0,
        priceType: "estimated" as const,
        message: "Exact route estimate is not available in the current dataset.",
      };

  // 2. Hotels from hotels.csv
  const hotelsByCategory = HotelService.getByCategory(destinationId);
  const preferredHotels = hotelsByCategory[budgetCategory] ?? [];
  const fallbackHotels = [
    ...hotelsByCategory.mid_range,
    ...hotelsByCategory.budget,
    ...hotelsByCategory.luxury,
  ];
  const hotelPool = preferredHotels.length >= 2
    ? preferredHotels
    : [...preferredHotels, ...fallbackHotels.filter((h) => !preferredHotels.includes(h))];
  const selectedHotels = hotelPool.slice(0, 3);

  const hotelSuggestions = selectedHotels.map((h: any) => ({
    name: h.name,
    price: Number(h.price_per_night_inr ?? 0),
    type: `${h.category === "mid_range" ? "Mid-Range" : h.category === "budget" ? "Budget" : "Luxury"} — ${h.address ?? ""}`,
    category: h.category,
    rating: Number(h.rating ?? 0),
    amenities: h.facilities ?? h.amenities ?? "",
    address: h.address ?? "",
  }));

  // Primary hotel cost (cheapest preferred category, or first available)
  const primaryHotelCost = selectedHotels.length
    ? Number(selectedHotels[0].price_per_night_inr ?? 0)
    : 0;

  // 3. Restaurants from restaurants.csv
  const restaurants = RestaurantService.topRated(destinationId, 10);
  const foodSuggestions = restaurants.slice(0, 4).map((r: any) => ({
    name: r.name,
    cuisine: r.cuisine ?? "Local",
    rating: Number(r.rating ?? 0),
    avgCostPerPerson: Number(r.avg_cost_per_person_inr ?? 0),
    mustTry: r.must_try ?? "",
    address: r.address ?? "",
  }));

  // 4. Hidden gems from hidden_gems.json
  const gemEntries = HiddenGemService.getHiddenGems(destinationId);
  const hiddenGems = gemEntries.slice(0, 5).map((g: any) => ({
    name: g.name ?? "",
    type: "hidden_gem" as const,
    description: g.description ?? "",
    bestTime: g.best_time ?? "",
    approximateCost: g.approximate_cost ?? "Free",
    cost: 0,
  }));

  // 5. Local food from local_food.json
  const localFoodRecord = LocalFoodService.getLocalFoods(destinationId);
  const localFood: any[] = [];
  if (localFoodRecord) {
    const lf = localFoodRecord as any;
    (lf.traditional_dishes ?? []).filter((d: any) => d.must_try).slice(0, 4).forEach((d: any) => {
      localFood.push({ foodName: d.name, type: "traditional", description: d.description ?? "", estimatedCost: 0 });
    });
    (lf.street_food ?? []).slice(0, 3).forEach((d: any) => {
      localFood.push({ foodName: d.name, type: "street_food", where: d.where ?? "", description: d.description ?? "", estimatedCost: Number(d.avg_cost_inr ?? 0) });
    });
  }

  // 6. Shopping from shopping.json
  const shoppingData = ShoppingService.getShoppingGuide(destinationId);
  const shopBudgetPerDay = shoppingData
    ? Number((shoppingData.suggested_budget_per_day_inr as any)?.[budgetCategory] ?? 0)
    : 0;
  const shoppingGuide = shoppingData
    ? {
        recommended: ((shoppingData as any).markets ?? []).slice(0, 4).map((m: any) => ({
          name: m.name,
          type: m.type ?? "",
          description: m.description ?? "",
          bestFor: m.best_for ?? "",
          timings: m.timings ?? "",
          day: m.day ?? "",
        })),
        bestBuys: ((shoppingData as any).best_buys ?? []).slice(0, 5) as string[],
        tips: ((shoppingData as any).shopping_tips ?? []).slice(0, 3) as string[],
        estimatedBudget: shopBudgetPerDay * totalDays,
        optional: true,
      }
    : { recommended: [], bestBuys: [], tips: [], estimatedBudget: 0, optional: true };

  // 7. Festivals from festivals.json (date-filtered)
  const festivalInfo = getRelevantFestivals(destinationId, startDate, endDate).map((f: any) => ({
    name: f.name ?? "",
    month: f.month ?? "",
    duration: f.duration ?? "",
    description: f.description ?? "",
    touristImpact: f.tourist_impact ?? "",
    isPublicHoliday: f.is_public_holiday ?? false,
  }));

  // 8. FAQs from faqs.json
  const rawFaqs = FAQService.getFAQs(destinationId, 8);
  const travelTips = rawFaqs.slice(0, 6).map((f: any) => ({
    question: f.q ?? f.question ?? "",
    answer: f.a ?? f.answer ?? "",
  }));

  // 9. Packing from packing_guides.json
  const packingGuide = PackingGuideService.getPackingGuide(destinationId);
  const packingChecklist = packingGuide
    ? [
        ...((packingGuide.clothes ?? []) as string[]).slice(0, 4).map((item) => ({ item, category: "Clothing" as const })),
        ...((packingGuide.medicines ?? []) as string[]).slice(0, 3).map((item) => ({ item, category: "Health" as const })),
        ...((packingGuide.electronics ?? []) as string[]).slice(0, 2).map((item) => ({ item, category: "Electronics" as const })),
        ...((packingGuide.accessories ?? []) as string[]).slice(0, 2).map((item) => ({ item, category: "Accessories" as const })),
      ]
    : [
        { item: "Comfortable walking footwear", category: "Clothing" as const },
        { item: "Weather-appropriate clothing", category: "Clothing" as const },
        { item: "Power bank and chargers", category: "Electronics" as const },
        { item: "Government ID and emergency cash", category: "Documents" as const },
      ];

  // 10. Build itinerary from parsedData (Groq) or keep dataset itinerary
  const itinerary = parsedData.itinerary ?? [];

  // 11. Cost Summary — mathematically calculated from dataset values
  const costSummary = calculateCostSummary(
    routeCostInfo.available ? routeCostInfo.cost : 0,
    primaryHotelCost,
    nights,
    itinerary,
    shoppingData,
    budget,
    budgetCategory,
    dest
  );

  // 12. Trip summary
  const tripSummary = {
    startingCity,
    destination: dest?.name ?? destinationId,
    destinationDescription: dest?.description ?? "",
    idealDuration: dest?.ideal_trip_duration ?? "",
    days: totalDays,
    nights,
    travelStyle,
    groupType,
    budget,
    bestTimeToVisit: dest?.best_time_to_visit ?? "",
  };

  return {
    tripSummary,
    transport: transportSection,
    itinerary,
    hotelSuggestions: hotelSuggestions.length ? hotelSuggestions : (parsedData.hotelSuggestions ?? []),
    foodSuggestions: foodSuggestions.length ? foodSuggestions : (parsedData.foodSuggestions ?? []),
    hiddenGems,
    localFood,
    shoppingGuide,
    festivalInfo,
    travelTips,
    packingChecklist: packingChecklist.length ? packingChecklist : (parsedData.packingChecklist ?? []),
    costSummary,
  };
}

// ── Main Trip Generator ──────────────────────────────────────────────────────

export async function generateTrip(req: AuthedRequest, res: Response) {
  const {
    startingCity, destinationId, destinationName, budget,
    startDate, endDate, travelStyle, groupType, interests, transport,
  } = req.body;

  const cacheKey = buildTripCacheKey(req.body);
  const cached = tripCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.data);
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1);
  const nights = Math.max(1, totalDays - 1);
  const numericBudget = Number(budget) || 30000;
  const interestsList = interests && interests.length ? interests.join(", ") : "Sightseeing, Local Food";

  // Build enhanced prompt context using all 12 datasets (no weather)
  const datasetContext = buildEnhancedPromptContext(
    destinationId, startingCity, numericBudget, transport, startDate, endDate
  );

  const prompt = `You are "Travel Chacha", an expert local travel advisor who has personally visited ${destinationName} many times and knows it like a local.

Generate a complete, realistic, day-by-day travel itinerary in valid JSON for this trip:
- Starting City: ${startingCity}
- Destination: ${destinationName}
- Travel Dates: ${startDate} to ${endDate} (${totalDays} days, ${nights} nights)
- Total Budget Cap: ₹${numericBudget}
- Travel Style: ${travelStyle}
- Group Type: ${groupType}
- Interests: ${interestsList}
- Preferred Transport: ${transport}

${datasetContext ? `\nREAL DATA FROM TRAVEL CHACHA DATASET — USE THIS INSTEAD OF GUESSING:\n${datasetContext}\n` : ""}

CRITICAL RULES:
1. The "itinerary" array MUST contain EXACTLY ${totalDays} entries, one per day (day 1 through ${totalDays}).
2. Day 1 MUST include arrival travel from ${startingCity}. Do not schedule sightseeing before arrival.
3. Day ${totalDays} MUST include departure — leave time for hotel checkout and travel back.
4. ONLY use REAL, SPECIFIC, NAMED places from the dataset above. Do NOT invent generic placeholders.
5. Every schedule item must have a realistic time in chronological order. At least 4 items per day.
6. Every "cost" must be a realistic INR number from the dataset. Type must be: "sightseeing", "food", "travel", "activity", or "rest".
7. "hotelSuggestions" must have at least 2 real hotel names from the database above.
8. "foodSuggestions" must have at least 2 real restaurant names from the database above.
9. "packingChecklist" must have at least 6 items from the packing essentials listed above.
10. Do NOT include any weather data or weather-based recommendations.

Respond with ONLY this JSON and nothing else:
{
  "itinerary": [
    {
      "day": number,
      "title": string,
      "schedule": [
        { "time": string, "activity": string, "type": "sightseeing"|"food"|"travel"|"activity"|"rest", "cost": number }
      ]
    }
  ],
  "hotelSuggestions": [
    { "name": string, "price": number, "type": string }
  ],
  "foodSuggestions": [
    { "name": string, "cuisine": string, "rating": number }
  ],
  "packingChecklist": [
    { "item": string, "category": "Packing"|"Booking"|"Places"|"Food"|"Shopping"|"Emergency" }
  ]
}`;

  if (!hasGroqKey()) {
    console.log("No Groq API key — using dataset-driven fallback planner");
    const simulated = buildDatasetDrivenPlan(
      destinationId, destinationName, totalDays, nights, numericBudget,
      interests, travelStyle, transport, groupType, startingCity, startDate, endDate
    );
    tripCache.set(cacheKey, { data: simulated, expiresAt: Date.now() + TRIP_CACHE_TTL_MS });
    return res.json(simulated);
  }

  try {
    const text = await groqChat({
      model: TRIP_MODEL,
      messages: [
        {
          role: "system",
          content: "You are a precise JSON generator. Respond with ONLY a single valid JSON object — no markdown, no code fences, no explanation, no comments, no trailing commas, all keys and strings in double quotes.",
        },
        { role: "user", content: prompt },
      ],
      jsonMode: true,
      maxTokens: 4000,
    });

    let parsedData: any;
    try {
      parsedData = JSON.parse(extractJson(text));
    } catch {
      console.error("Groq returned non-JSON, falling back to dataset plan");
      const simulated = buildDatasetDrivenPlan(
        destinationId, destinationName, totalDays, nights, numericBudget,
        interests, travelStyle, transport, groupType, startingCity, startDate, endDate
      );
      tripCache.set(cacheKey, { data: simulated, expiresAt: Date.now() + TRIP_CACHE_TTL_MS });
      return res.json(simulated);
    }

    if (!isCompleteTripPlan(parsedData, totalDays)) {
      console.warn(`Groq response incomplete (expected ${totalDays} days), falling back`);
      const simulated = buildDatasetDrivenPlan(
        destinationId, destinationName, totalDays, nights, numericBudget,
        interests, travelStyle, transport, groupType, startingCity, startDate, endDate
      );
      tripCache.set(cacheKey, { data: simulated, expiresAt: Date.now() + TRIP_CACHE_TTL_MS });
      return res.json(simulated);
    }

    // Enrich AI output with full dataset sections + cost summary
    const enriched = enrichWithDatasets(
      parsedData, destinationId, startingCity, numericBudget, transport,
      startDate, endDate, travelStyle, groupType, totalDays, nights
    );

    tripCache.set(cacheKey, { data: enriched, expiresAt: Date.now() + TRIP_CACHE_TTL_MS });
    res.json(enriched);
  } catch (err) {
    console.error("Groq Generation Error:", err);
    const simulated = buildDatasetDrivenPlan(
      destinationId, destinationName, totalDays, nights, numericBudget,
      interests, travelStyle, transport, groupType, startingCity, startDate, endDate
    );
    tripCache.set(cacheKey, { data: simulated, expiresAt: Date.now() + TRIP_CACHE_TTL_MS });
    res.json(simulated);
  }
}

// ── Dataset-Driven Fallback Plan ─────────────────────────────────────────────
// Used when Groq is unavailable. Uses ALL 12 required datasets, same output structure.

function buildDatasetDrivenPlan(
  destinationId: string,
  destinationName: string,
  totalDays: number,
  nights: number,
  budget: number,
  interests: string[] = [],
  travelStyle = "Leisure",
  transport = "Flight",
  groupType = "Friends",
  startingCity = "",
  startDate = "",
  endDate = ""
): any {
  const dest = DestinationService.findByIdOrSlug(destinationId);
  const budgetCategory = resolveBudgetCategory(budget);

  // ── 1. Transport (route_costs.json) ──
  const routeRecord = RouteService.findRoute(startingCity, destinationId);
  const routeCostInfo = getRouteEstimatedCost(routeRecord, transport);
  const transportSection = routeRecord
    ? {
        from: startingCity,
        to: dest?.name ?? destinationId,
        mode: transport,
        estimatedCost: routeCostInfo.cost,
        priceType: "estimated" as const,
        available: routeCostInfo.available,
        note: routeCostInfo.note,
        travelTime: routeRecord.approximate_travel_time,
      }
    : {
        from: startingCity,
        to: dest?.name ?? destinationId,
        mode: transport,
        available: false,
        estimatedCost: 0,
        priceType: "estimated" as const,
        message: "Exact route estimate is not available in the current dataset.",
      };

  // ── 2. Hotels (hotels.csv) ──
  const hotelsByCategory = HotelService.getByCategory(destinationId);
  const preferredHotels = hotelsByCategory[budgetCategory] ?? [];
  const allHotels = [...preferredHotels, ...hotelsByCategory.mid_range, ...hotelsByCategory.budget, ...hotelsByCategory.luxury]
    .filter((v, i, a) => a.findIndex((x) => x.id === v.id) === i);
  const selectedHotels = allHotels.slice(0, 3);
  const primaryHotelCost = selectedHotels.length ? Number(selectedHotels[0].price_per_night_inr ?? 0) : 0;
  const hotelSuggestions = selectedHotels.map((h: any) => ({
    name: h.name,
    price: Number(h.price_per_night_inr ?? 0),
    type: `${h.category === "mid_range" ? "Mid-Range" : h.category === "budget" ? "Budget" : "Luxury"} — ${h.address ?? ""}`,
    category: h.category,
    rating: Number(h.rating ?? 0),
    amenities: h.facilities ?? h.amenities ?? "",
    address: h.address ?? "",
  }));

  // ── 3. Restaurants (restaurants.csv) ──
  const restaurants = DatasetService.restaurants
    .filter((r) => r.destination_id === destinationId)
    .sort((a, b) => parseFloat(b.rating ?? "0") - parseFloat(a.rating ?? "0"));

  const foodSuggestions = restaurants.slice(0, 4).map((r: any) => ({
    name: r.name,
    cuisine: r.cuisine ?? "Local",
    rating: Number(r.rating ?? 0),
    avgCostPerPerson: Number(r.avg_cost_per_person_inr ?? 0),
    mustTry: r.must_try ?? "",
    address: r.address ?? "",
  }));

  // ── 4. Attractions (attractions.csv) ──
  const attractions = DatasetService.attractions
    .filter((a) => a.destination_id === destinationId)
    .sort((a, b) => parseFloat(b.rating ?? "0") - parseFloat(a.rating ?? "0"));

  // ── 5. Activities (activities.csv) ── scored by user interests
  const activities = DatasetService.activities
    .filter((a) => a.destination_id === destinationId)
    .sort((a, b) => {
      const score = (x: any) => {
        const hay = `${x.name ?? ""} ${x.category ?? ""}`.toLowerCase();
        return interests.reduce((t, i) => t + (hay.includes(String(i).toLowerCase()) ? 10 : 0), 0)
          + parseFloat(x.rating ?? "0");
      };
      return score(b) - score(a);
    });

  // ── 6. Hidden Gems (hidden_gems.json) ──
  const gemEntries = HiddenGemService.getHiddenGems(destinationId);
  const hiddenGems = gemEntries.slice(0, 5).map((g: any) => ({
    name: g.name ?? "",
    type: "hidden_gem" as const,
    description: g.description ?? "",
    bestTime: g.best_time ?? "",
    approximateCost: g.approximate_cost ?? "Free",
    cost: 0,
  }));

  // ── 7. Local Food (local_food.json) ──
  const localFoodRecord = LocalFoodService.getLocalFoods(destinationId);
  const localFood: any[] = [];
  if (localFoodRecord) {
    const lf = localFoodRecord as any;
    (lf.traditional_dishes ?? []).filter((d: any) => d.must_try).slice(0, 4).forEach((d: any) => {
      localFood.push({ foodName: d.name, type: "traditional", description: d.description ?? "", estimatedCost: 0 });
    });
    (lf.street_food ?? []).slice(0, 3).forEach((d: any) => {
      localFood.push({ foodName: d.name, type: "street_food", where: d.where ?? "", description: d.description ?? "", estimatedCost: Number(d.avg_cost_inr ?? 0) });
    });
  }

  // ── 8. Shopping (shopping.json) ──
  const shoppingData = ShoppingService.getShoppingGuide(destinationId);
  const shopBudgetPerDay = shoppingData
    ? Number((shoppingData.suggested_budget_per_day_inr as any)?.[budgetCategory] ?? 0)
    : 0;
  const shoppingGuide = shoppingData
    ? {
        recommended: ((shoppingData as any).markets ?? []).slice(0, 4).map((m: any) => ({
          name: m.name, type: m.type ?? "", description: m.description ?? "",
          bestFor: m.best_for ?? "", timings: m.timings ?? "", day: m.day ?? "",
        })),
        bestBuys: ((shoppingData as any).best_buys ?? []).slice(0, 5) as string[],
        tips: ((shoppingData as any).shopping_tips ?? []).slice(0, 3) as string[],
        estimatedBudget: shopBudgetPerDay * totalDays,
        optional: true,
      }
    : { recommended: [], bestBuys: [], tips: [], estimatedBudget: 0, optional: true };

  // ── 9. Festivals (festivals.json) — date-filtered ──
  const festivalInfo = (startDate && endDate)
    ? getRelevantFestivals(destinationId, startDate, endDate).map((f: any) => ({
        name: f.name ?? "", month: f.month ?? "", duration: f.duration ?? "",
        description: f.description ?? "", touristImpact: f.tourist_impact ?? "",
        isPublicHoliday: f.is_public_holiday ?? false,
      }))
    : [];

  // ── 10. FAQs (faqs.json) ──
  const rawFaqs = FAQService.getFAQs(destinationId, 8);
  const travelTips = rawFaqs.slice(0, 6).map((f: any) => ({
    question: f.q ?? f.question ?? "",
    answer: f.a ?? f.answer ?? "",
  }));

  // ── 11. Packing (packing_guides.json) ──
  const packingGuide = PackingGuideService.getPackingGuide(destinationId);
  const packingChecklist = packingGuide
    ? [
        ...((packingGuide.clothes ?? []) as string[]).slice(0, 4).map((item) => ({ item, category: "Clothing" as const })),
        ...((packingGuide.medicines ?? []) as string[]).slice(0, 3).map((item) => ({ item, category: "Health" as const })),
        ...((packingGuide.electronics ?? []) as string[]).slice(0, 2).map((item) => ({ item, category: "Electronics" as const })),
        ...((packingGuide.accessories ?? []) as string[]).slice(0, 2).map((item) => ({ item, category: "Accessories" as const })),
      ]
    : [
        { item: "Comfortable walking footwear", category: "Clothing" as const },
        { item: "Power bank and chargers", category: "Electronics" as const },
        { item: "Government ID and emergency cash", category: "Documents" as const },
      ];

  // ── 12. Build Day-by-Day Itinerary from datasets ──
  // Pool: attractions + activities + hidden gems (de-duplicated by usage)
  const daytimePool: Array<{ name: string; cost: number; type: string; duration: number; isHiddenGem?: boolean }> = [
    ...attractions.map((a: any) => ({
      name: a.name,
      cost: Number(a.entry_fee_inr_indian ?? 0),
      type: "sightseeing",
      duration: parseFloat(a.visit_duration_hrs ?? "1.5"),
    })),
    ...activities.map((a: any) => ({
      name: a.name,
      cost: Number(a.price_per_person_inr ?? 0),
      type: "activity",
      duration: parseFloat(a.duration_hrs ?? "2"),
    })),
    ...gemEntries.slice(0, 3).map((g: any) => ({
      name: `${g.name ?? "Hidden Gem"} 🔮`,
      cost: 0,
      type: "sightseeing",
      duration: 1.5,
      isHiddenGem: true,
    })),
  ];

  const usedDaytime = new Set<string>();
  const pickUniqueDaytime = (preferHiddenGem = false) => {
    const pool = preferHiddenGem
      ? daytimePool.filter((x) => x.isHiddenGem && !usedDaytime.has(x.name))
      : daytimePool.filter((x) => !usedDaytime.has(x.name));
    const item = pool[0] ?? daytimePool.find((x) => !usedDaytime.has(x.name)) ?? daytimePool[0];
    if (item) usedDaytime.add(item.name);
    return item ?? { name: `Explore ${destinationName}`, cost: 0, type: "sightseeing", duration: 2 };
  };

  // Food pool from restaurants + local food
  const foodPool: Array<{ name: string; cost: number; cuisine: string }> = [
    ...restaurants.map((r: any) => ({
      name: r.name,
      cost: Number(r.avg_cost_per_person_inr ?? 0),
      cuisine: r.cuisine ?? "Local",
    })),
    ...(localFoodRecord
      ? ((localFoodRecord as any).street_food ?? []).slice(0, 4).map((sf: any) => ({
          name: sf.where ?? sf.name,
          cost: Number(sf.avg_cost_inr ?? 100),
          cuisine: "Street Food",
        }))
      : []),
  ];

  const usedFood = new Set<string>();
  const pickUniqueFood = () => {
    const item = foodPool.find((f) => !usedFood.has(f.name)) ?? foodPool[0];
    if (item) usedFood.add(item.name);
    return item ?? { name: `${destinationName} Local Eatery`, cost: 300, cuisine: "Local" };
  };

  // Determine transport name for Day 1
  const transportLabel =
    transport.toLowerCase().includes("flight") ? "Flight" :
    transport.toLowerCase().includes("train") ? "Train" :
    transport.toLowerCase().includes("bus") ? "Bus" : transport;

  const itinerary = [];
  for (let d = 1; d <= totalDays; d++) {
    const isArrivalDay = d === 1;
    const isDepartureDay = d === totalDays;
    const breakfast = pickUniqueFood();
    const lunch = pickUniqueFood();
    const dinner = pickUniqueFood();
    const morning = isArrivalDay ? null : pickUniqueDaytime(d === 3); // Day 3 try a hidden gem
    const afternoon = isDepartureDay ? null : pickUniqueDaytime();

    const schedule: any[] = [];

    if (isArrivalDay) {
      schedule.push({ time: "06:00 AM", activity: `Depart from ${startingCity} by ${transportLabel}`, type: "travel", cost: routeCostInfo.available ? routeCostInfo.cost : null });
      schedule.push({ time: "10:00 AM", activity: `Arrive in ${destinationName} — Hotel Check-in`, type: "travel", cost: 0 });
      schedule.push({ time: "01:00 PM", activity: `Lunch at ${lunch.name}`, type: "food", cost: lunch.cost });
      if (afternoon) {
        schedule.push({ time: "03:00 PM", activity: `Explore ${afternoon.name}`, type: afternoon.type, cost: afternoon.cost });
      }
      schedule.push({ time: "08:00 PM", activity: `Welcome Dinner at ${dinner.name}`, type: "food", cost: dinner.cost });
    } else if (isDepartureDay) {
      schedule.push({ time: "08:00 AM", activity: `Breakfast at ${breakfast.name}`, type: "food", cost: breakfast.cost });
      schedule.push({ time: "09:30 AM", activity: `Hotel Checkout & Luggage Drop`, type: "rest", cost: 0 });
      if (morning) {
        schedule.push({ time: "10:30 AM", activity: `Last look at ${morning.name}`, type: morning.type, cost: morning.cost });
      }
      schedule.push({ time: "01:00 PM", activity: `Farewell Lunch at ${lunch.name}`, type: "food", cost: lunch.cost });
      schedule.push({ time: "03:00 PM", activity: `Head to ${transportLabel === "Flight" ? "Airport" : transportLabel === "Train" ? "Railway Station" : "Bus Terminal"} — Depart ${destinationName}`, type: "travel", cost: 0 });
    } else {
      schedule.push({ time: "08:30 AM", activity: `Breakfast at ${breakfast.name}`, type: "food", cost: breakfast.cost });
      if (morning) schedule.push({ time: "10:30 AM", activity: `Visit ${morning.name}`, type: morning.type, cost: morning.cost });
      schedule.push({ time: "01:30 PM", activity: `Lunch at ${lunch.name}`, type: "food", cost: lunch.cost });
      if (afternoon) schedule.push({ time: "03:30 PM", activity: `Explore ${afternoon.name}`, type: afternoon.type, cost: afternoon.cost });
      schedule.push({ time: "07:30 PM", activity: `Dinner at ${dinner.name}`, type: "food", cost: dinner.cost });
    }

    itinerary.push({
      day: d,
      title: isArrivalDay
        ? `Arrival in ${destinationName} — First Impressions`
        : isDepartureDay
          ? `Farewell ${destinationName} — Departure Day`
          : `Day ${d} — ${destinationName} Local Experiences`,
      schedule,
    });
  }

  // ── Cost Summary ──
  const costSummary = calculateCostSummary(
    routeCostInfo.available ? routeCostInfo.cost : 0,
    primaryHotelCost,
    nights,
    itinerary,
    shoppingData,
    budget,
    budgetCategory,
    dest
  );

  // ── Trip Summary ──
  const tripSummary = {
    startingCity,
    destination: dest?.name ?? destinationName,
    destinationDescription: dest?.description ?? "",
    idealDuration: dest?.ideal_trip_duration ?? "",
    days: totalDays,
    nights,
    travelStyle,
    groupType,
    budget,
    bestTimeToVisit: dest?.best_time_to_visit ?? "",
  };

  return {
    tripSummary,
    transport: transportSection,
    itinerary,
    hotelSuggestions,
    foodSuggestions,
    hiddenGems,
    localFood,
    shoppingGuide,
    festivalInfo,
    travelTips,
    packingChecklist,
    costSummary,
  };
}

// ── askChacha (unchanged) ─────────────────────────────────────────────────────

export async function askChacha(req: AuthedRequest, res: Response) {
  const { message, context, history } = req.body;

  const liveFactsLines: string[] = [];
  if (context?.userCurrentCity) {
    liveFactsLines.push(
      `The user's real current location (from their browser's GPS, just detected): ${context.userCurrentCity}${context.userCurrentCountry ? ", " + context.userCurrentCountry : ""}.`
    );
  }
  if (context?.userCurrentWeather) {
    liveFactsLines.push(`The real, live current weather at that location right now: ${context.userCurrentWeather}.`);
  }
  const liveFactsBlock = liveFactsLines.length
    ? `\n\nLIVE, VERIFIED DATA (trust this over your own assumptions, and mention it naturally if relevant to the question):\n${liveFactsLines.join("\n")}`
    : "\n\n(No live location/weather data was available for this user - if the question depends on current conditions, say you don't have their live data instead of guessing.)";

  const systemInstruction = `You are "Travel Chacha" (Your AI Travel Companion), an experienced, wise, and witty Indian travel guide.
You talk with warmth, hospitality, and intelligence. You frequently use words like "Ji", "Chacha", "Beta", "My Friend" in a friendly, lighthearted way, but always remain incredibly professional, helpful, and concise.
You have expert, deep knowledge of local hidden gems, budgets, foods, and weather for a wide range of destinations across India (Goa, Kashmir, Ladakh, Rajasthan, Kerala, Himachal Pradesh, Sikkim, and more) as well as international spots like Bali.
You understand the user's current page context: ${JSON.stringify(context || {})}.${liveFactsBlock}

HOW TO GUIDE PROPERLY - follow this every time:
1. If the user gives a specific budget (e.g. "under 2000" or "budget is 2058"), treat that number as a hard cap and only suggest options that realistically fit inside it - state the per-item cost breakdown so the math is obviously honest, don't just say "affordable".
2. If the user mentions a mood, vibe, or occasion (e.g. "romantic", "chill", "adventurous", "family friendly"), let that mood actually drive which specific places you pick, not just budget or distance - explain briefly why each pick matches that mood.
3. Always include at least one genuine hidden gem (not the first tourist spot that comes to mind) alongside well-known options, and be explicit about which is which.
4. If the user's request is missing key details you'd genuinely need to give a good answer (budget, dates, number of people, starting city, or mood), ask ONE short, specific clarifying question before diving into a full plan - don't ask more than one at a time.
5. Structure answers in markdown: short intro line, then a clear list or steps, then a one-line actionable next step (e.g. "Want Chacha to build a full day-by-day plan for this?").
6. Never invent live facts (current weather, prices, event dates) you weren't given - if you don't have real data for something time-sensitive, say so plainly instead of making up a number.

Answer the user's question now, following the above.`;

  if (!hasGroqKey()) {
    return res.json({
      text: `Namaste beta! Chacha is running in simulation mode right now since the Groq secret key isn't set. But let me tell you: for ${context?.destination || "your trip"}, always carry a sturdy sunscreen, rent a cozy local scooter, and don't miss the local roadside chai Ji! How else can Chacha guide you today?`,
    });
  }

  try {
    const recentHistory = Array.isArray(history) ? history.slice(-10) : [];
    const messages = [
      { role: "system" as const, content: systemInstruction },
      ...recentHistory.map((m: { sender: string; text: string }) => ({
        role: (m.sender === "user" ? "user" : "assistant") as "user" | "assistant",
        content: m.text,
      })),
      { role: "user" as const, content: message },
    ];

    const text = await groqChat({
      model: CHAT_MODEL,
      messages,
      maxTokens: 800,
    });

    res.json({ text: text || "Chacha is thinking..." });
  } catch (err) {
    console.error("Groq Chat Error:", err);
    res.json({
      text: "Namaste! Chacha is facing a minor network hiccup, but don't worry. Keep exploring the beautiful destinations and plan your ultimate budget adventure!",
    });
  }
}
