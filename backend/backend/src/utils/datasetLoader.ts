/**
 * datasetLoader.ts
 * ─────────────────
 * BACKWARD-COMPATIBLE SHIM
 *
 * All dataset loading is now handled by src/services/dataset/DatasetService.ts.
 * This file re-exports the same public API that controllers already import so
 * that NO controller or route file needs to change.
 *
 * Controllers should continue importing from "../utils/datasetLoader.js" as
 * they do today. Internally every call delegates to the new service layer
 * which serves data exclusively from the in-memory cache populated at startup.
 */

import { DatasetService } from "../services/dataset/DatasetService.js";
import { DestinationService } from "../services/dataset/DestinationService.js";
import { HotelService } from "../services/dataset/HotelService.js";
import { RestaurantService } from "../services/dataset/RestaurantService.js";
import { ActivityService } from "../services/dataset/ActivityService.js";
import { RouteService } from "../services/dataset/RouteService.js";
import { WeatherService } from "../services/dataset/WeatherService.js";
import { HiddenGemService } from "../services/dataset/HiddenGemService.js";
import { PackingGuideService } from "../services/dataset/PackingGuideService.js";
import { ShoppingService } from "../services/dataset/ShoppingService.js";
import { LocalFoodService } from "../services/dataset/LocalFoodService.js";
import { FestivalService } from "../services/dataset/FestivalService.js";
import { FAQService } from "../services/dataset/FAQService.js";

// ── Public API (identical signatures to the old datasetLoader) ───────────────

/** Get full destination record by id or slug */
export function getDestinationById(id: string) {
  return DestinationService.findByIdOrSlug(id);
}

/** Get all destinations */
export function getAllDestinations() {
  return DatasetService.destinations;
}

/** Build a rich context object for the AI prompt */
export function buildAIContext(destinationId: string, fromCity?: string) {
  const dest = DestinationService.findByIdOrSlug(destinationId);
  if (!dest) return null;

  const id = dest.id as string;

  const destHotels = HotelService.getByCategory(id);
  const topHotels = {
    budget:    destHotels.budget.slice(0, 3),
    mid_range: destHotels.mid_range.slice(0, 3),
    luxury:    destHotels.luxury.slice(0, 3),
  };

  const destRestaurants = RestaurantService.topRated(id, 10);
  const destAttractions = ActivityService.topRatedAttractions(id, 10);
  const destActivities  = ActivityService.getActivities(id);
  const destWeather     = WeatherService.getWeather(id);
  const destGems        = HiddenGemService.getHiddenGems(id);
  const destPacking     = PackingGuideService.getPackingGuide(id);
  const destShopping    = ShoppingService.getShoppingGuide(id);
  const destFood        = LocalFoodService.getLocalFoods(id);
  const destFestivals   = FestivalService.getFestivals(id);
  const destFAQs        = FAQService.getFAQs(id, 10);

  let routeCost = null;
  if (fromCity) {
    routeCost = RouteService.findRoute(fromCity, id) ?? null;
  }

  return {
    destination: dest,
    hotels:      topHotels,
    restaurants: destRestaurants,
    attractions: destAttractions,
    activities:  destActivities,
    weather:     destWeather,
    hiddenGems:  destGems,
    packing:     destPacking,
    shopping:    destShopping,
    localFood:   destFood,
    festivals:   destFestivals,
    faqs:        destFAQs,
    routeCost,
    dailyCosts:  dest.daily_costs ?? null,
  };
}

/** Compact summary of dataset context for AI prompt injection */
export function buildAIPromptContext(
  destinationId: string,
  fromCity?: string,
  budget?: string
): string {
  const ctx = buildAIContext(destinationId, fromCity);
  if (!ctx) return "";

  const {
    destination: d,
    hotels: h,
    restaurants: r,
    attractions: a,
    activities: act,
    weather: w,
    hiddenGems: gems,
    packing: pk,
    localFood: food,
    festivals: fest,
    routeCost: rc,
    dailyCosts: dc,
  } = ctx;

  // budget from frontend is a NUMBER (e.g. 25000), not a label string.
  // Map numeric ranges to dataset cost tier keys, or use string label if passed.
  function resolveBudgetKey(raw: unknown): string {
    if (raw == null) return "mid_range";
    const asStr = String(raw).toLowerCase().replace(/[\s-]/g, "_");
    if (["budget", "mid_range", "luxury"].includes(asStr)) return asStr;
    const num = Number(raw);
    if (!isNaN(num)) {
      if (num <= 15000) return "budget";
      if (num <= 50000) return "mid_range";
      return "luxury";
    }
    return "mid_range";
  }

  const budgetKey = resolveBudgetKey(budget) as keyof typeof dc;
  const costs =
    (dc as Record<string, Record<string, unknown>> | null)?.[budgetKey] ??
    (dc as Record<string, Record<string, unknown>> | null)?.["mid_range"] ??
    {};

  const lines: string[] = [
    `=== TRAVEL CHACHA DATASET CONTEXT FOR ${d.name.toUpperCase()} ===`,
    ``,
    `DESTINATION FACTS:`,
    `- State: ${d.state} | Climate: ${d.climate}`,
    `- Best Time: ${d.best_time_to_visit} | Ideal Duration: ${d.ideal_trip_duration}`,
    `- Safety Rating: ${d.safety_rating}/5`,
    `- Emergency: Police ${(d.emergency_contacts as Record<string,string>)?.police ?? "100"} | Medical ${(d.emergency_contacts as Record<string,string>)?.medical ?? "108"}`,
    `- Languages: ${((d.languages ?? []) as string[]).join(", ")}`,
    `- Airport: ${d.nearest_airport}`,
    `- Railway: ${d.nearest_railway_station}`,
    ``,
    `DAILY COST ESTIMATES (${String(budgetKey).replace("_", " ")} traveller):`,
    `- Hotel/night: ₹${(costs as Record<string,unknown>).hotel_per_day ?? "~"} | Food/day: ₹${(costs as Record<string,unknown>).food_per_day ?? "~"}`,
    `- Activities/day: ₹${(costs as Record<string,unknown>).activities_per_day ?? "~"} | Local transport: ₹${(costs as Record<string,unknown>).local_transport_per_day ?? "~"}`,
    `- Suggested shopping (OPTIONAL): ₹${(costs as Record<string,unknown>).suggested_shopping_per_day ?? "~"}/day`,
    ``,
  ];

  if (rc) {
    const rcAny = rc as Record<string, unknown>;
    lines.push(`TRAVEL FROM ${(rcAny.from_city as string).toUpperCase()} TO ${d.name.toUpperCase()}:`);
    const flight = rcAny.flight_cost_estimate as Record<string, unknown> | undefined;
    const train  = rcAny.train_cost_estimate  as Record<string, unknown> | undefined;
    const bus    = rcAny.bus_cost_estimate    as Record<string, unknown> | undefined;
    if (flight?.min) lines.push(`- Flight: ₹${flight.min}–₹${flight.max} | ${flight.note}`);
    if (train?.min)  lines.push(`- Train: ₹${train.min}–₹${train.max} | ${train.duration_hrs} hrs`);
    if (bus?.min)    lines.push(`- Bus: ₹${bus.min}–₹${bus.max} | ${bus.duration_hrs} hrs`);
    lines.push(``);
  }

  if (h.budget.length || h.mid_range.length || h.luxury.length) {
    lines.push(`REAL HOTELS IN DATABASE:`);
    [...h.budget, ...h.mid_range, ...h.luxury].forEach((hotel) =>
      lines.push(
        `- ${hotel.name} (${hotel.category}, ₹${hotel.price_per_night_inr}/night, ★${hotel.rating}) — ${hotel.address}`
      )
    );
    lines.push(``);
  }

  if (r.length) {
    lines.push(`REAL RESTAURANTS IN DATABASE:`);
    r.slice(0, 8).forEach((rest) =>
      lines.push(
        `- ${rest.name} | ${rest.cuisine} | Avg ₹${rest.avg_cost_per_person_inr}/person | ★${rest.rating} | Must-try: ${rest.must_try}`
      )
    );
    lines.push(``);
  }

  if (a.length) {
    lines.push(`REAL ATTRACTIONS IN DATABASE:`);
    a.slice(0, 8).forEach((attr) =>
      lines.push(
        `- ${attr.name} (${attr.type}) | Entry: ₹${attr.entry_fee_inr_indian} Indian / ₹${attr.entry_fee_inr_foreign} Foreign | Visit: ${attr.visit_duration_hrs}hrs | ★${attr.rating}`
      )
    );
    lines.push(``);
  }

  if (act.length) {
    lines.push(`REAL ACTIVITIES IN DATABASE:`);
    act.slice(0, 8).forEach((activity) =>
      lines.push(
        `- ${activity.name} (${activity.category}) | ₹${activity.price_per_person_inr}/person | ${activity.duration_hrs}hrs | Min age: ${activity.min_age}`
      )
    );
    lines.push(``);
  }

  if (gems.length) {
    lines.push(`HIDDEN GEMS:`);
    gems.slice(0, 4).forEach((g) =>
      lines.push(
        `- ${g.name}: ${(g.description ?? "").substring(0, 120)}...`
      )
    );
    lines.push(``);
  }

  if (food) {
    lines.push(`MUST-TRY LOCAL FOOD:`);
    (
      (food.traditional_dishes ?? []) as Array<{
        name?: string;
        description?: string;
        must_try?: boolean;
      }>
    )
      .filter((dish) => dish.must_try)
      .slice(0, 5)
      .forEach((dish) =>
        lines.push(`- ${dish.name}: ${(dish.description ?? "").substring(0, 100)}`)
      );
    lines.push(``);
  }

  if (w && (w as Record<string, unknown>).monthly_weather) {
    lines.push(`WEATHER OVERVIEW (sample months):`);
    const months = ["January", "April", "July", "October"];
    (
      (w as Record<string, unknown>).monthly_weather as Array<{
        month?: string;
        avg_high_c?: number;
        avg_low_c?: number;
        condition?: string;
      }>
    )
      .filter((m) => months.includes(m.month ?? ""))
      .forEach((m) =>
        lines.push(
          `- ${m.month}: ${m.avg_high_c}°C high / ${m.avg_low_c}°C low | ${m.condition}`
        )
      );
    lines.push(``);
  }

  if (pk) {
    lines.push(`PACKING ESSENTIALS:`);
    lines.push(`- Clothes: ${((pk.clothes ?? []) as string[]).slice(0, 5).join(", ")}`);
    lines.push(`- Medicines: ${((pk.medicines ?? []) as string[]).slice(0, 4).join(", ")}`);
    lines.push(``);
  }

  if (fest.length) {
    lines.push(`FESTIVALS & EVENTS:`);
    fest.slice(0, 4).forEach((f) =>
      lines.push(
        `- ${f.name} (${f.month}): ${(f.description ?? "").substring(0, 100)}`
      )
    );
    lines.push(``);
  }

  lines.push(`=== END OF DATASET CONTEXT ===`);
  lines.push(
    `IMPORTANT: Use the REAL hotel names, restaurant names, and attraction names from above in the itinerary. Do NOT invent generic placeholders.`
  );

  return lines.join("\n");
}
