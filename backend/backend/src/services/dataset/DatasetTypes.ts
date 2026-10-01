// ─── Destination ────────────────────────────────────────────────────────────

export interface DailyCostTier {
  hotel_per_day?: number;
  food_per_day?: number;
  activities_per_day?: number;
  local_transport_per_day?: number;
  suggested_shopping_per_day?: number;
}

export interface Destination {
  id: string;
  slug: string;
  name: string;
  state: string;
  district?: string;
  country?: string;
  tagline?: string;
  description?: string;
  history?: string;
  why_visit?: string;
  climate?: string;
  best_time_to_visit?: string;
  ideal_trip_duration?: string;
  safety_rating?: number;
  latitude?: number;
  longitude?: number;
  search_aliases?: string[];
  nearest_airport?: string;
  nearest_railway_station?: string;
  languages?: string[];
  emergency_contacts?: { police?: string; medical?: string };
  daily_costs?: {
    budget?: DailyCostTier;
    mid_range?: DailyCostTier;
    luxury?: DailyCostTier;
  };
  [key: string]: unknown;
}

// ─── Hotel ──────────────────────────────────────────────────────────────────

export interface Hotel {
  id: string;
  destination_id: string;
  name: string;
  category: "budget" | "mid_range" | "luxury" | string;
  stars?: string;
  price_per_night_inr?: string;
  address?: string;
  phone?: string;
  rating?: string;
  amenities?: string;
  website?: string;
  [key: string]: unknown;
}

// ─── Restaurant ─────────────────────────────────────────────────────────────

export interface Restaurant {
  id: string;
  destination_id: string;
  name: string;
  cuisine?: string;
  avg_cost_per_person_inr?: string;
  veg_friendly?: string;
  non_veg?: string;
  rating?: string;
  address?: string;
  must_try?: string;
  [key: string]: unknown;
}

// ─── Activity ───────────────────────────────────────────────────────────────

export interface Activity {
  id: string;
  destination_id: string;
  name: string;
  category?: string;
  price_per_person_inr?: string;
  difficulty?: string;
  duration_hrs?: string;
  min_age?: string;
  description?: string;
  [key: string]: unknown;
}

// ─── Attraction ─────────────────────────────────────────────────────────────

export interface Attraction {
  id: string;
  destination_id: string;
  name: string;
  type?: string;
  description?: string;
  entry_fee_inr_indian?: string;
  entry_fee_inr_foreign?: string;
  visit_duration_hrs?: string;
  rating?: string;
  [key: string]: unknown;
}

// ─── Route ──────────────────────────────────────────────────────────────────

export interface RouteCostEstimate {
  min?: number;
  max?: number;
  note?: string;
  duration_hrs?: number;
}

export interface Route {
  id: string;
  from_city: string;
  to_city: string;
  flight_cost_estimate?: RouteCostEstimate;
  train_cost_estimate?: RouteCostEstimate;
  bus_cost_estimate?: RouteCostEstimate;
  road_distance_km?: number;
  approximate_travel_time?: string;
  [key: string]: unknown;
}

// ─── Weather ────────────────────────────────────────────────────────────────

export interface MonthlyWeather {
  month: string;
  avg_high_c?: number;
  avg_low_c?: number;
  condition?: string;
  rainfall_mm?: number;
  humidity_percent?: number;
  [key: string]: unknown;
}

export interface Weather {
  destination_id: string;
  monthly_weather?: MonthlyWeather[];
  [key: string]: unknown;
}

// ─── Packing Guide ──────────────────────────────────────────────────────────

export interface PackingGuide {
  destination_id: string;
  season?: string;
  clothes?: string[];
  medicines?: string[];
  electronics?: string[];
  accessories?: string[];
  [key: string]: unknown;
}

// ─── Shopping ───────────────────────────────────────────────────────────────

export interface Shopping {
  destination_id: string;
  markets?: unknown[];
  best_buys?: string[];
  handicrafts?: string[];
  shopping_tips?: string[];
  suggested_budget_per_day_inr?: number;
  [key: string]: unknown;
}

// ─── Festival ───────────────────────────────────────────────────────────────

export interface FestivalEntry {
  name?: string;
  month?: string;
  description?: string;
  [key: string]: unknown;
}

export interface Festival {
  destination_id: string;
  festivals?: FestivalEntry[];
  [key: string]: unknown;
}

// ─── FAQ ────────────────────────────────────────────────────────────────────

export interface FAQEntry {
  question?: string;
  answer?: string;
  [key: string]: unknown;
}

export interface FAQ {
  destination_id: string;
  faqs?: FAQEntry[];
  [key: string]: unknown;
}

// ─── Hidden Gem ─────────────────────────────────────────────────────────────

export interface GemEntry {
  name?: string;
  description?: string;
  [key: string]: unknown;
}

export interface HiddenGem {
  destination_id: string;
  gems?: GemEntry[];
  [key: string]: unknown;
}

// ─── Local Food ─────────────────────────────────────────────────────────────

export interface FreePlace {
  id: string;
  destination: string;
  destinationId: string;
  name: string;
  area?: string;
  category?: string;
  description?: string;
  freeAccess: boolean;
  entryFee: number;
  currency?: string;
  paidOptionsAvailable?: boolean;
  bestTime?: string;
  recommendedDurationHours?: number;
  repeatable?: boolean;
  planningRole?: string[];
  tags?: string[];
  notes?: string;
  sourceFile?: string;
}

export interface LocalFood {
  destination_id: string;
  traditional_dishes?: unknown[];
  street_food?: unknown[];
  regional_sweets?: unknown[];
  best_food_experiences?: unknown[];
  [key: string]: unknown;
}

// ─── Full Dataset Cache ──────────────────────────────────────────────────────

export interface DatasetCache {
  destinations: Destination[];
  hotels: Hotel[];
  restaurants: Restaurant[];
  activities: Activity[];
  attractions: Attraction[];
  routeCosts: Route[];
  weather: Weather[];
  packingGuides: PackingGuide[];
  shopping: Shopping[];
  festivals: Festival[];
  faqs: FAQ[];
  hiddenGems: HiddenGem[];
  localFood: LocalFood[];
  freePlaces: FreePlace[];
}
