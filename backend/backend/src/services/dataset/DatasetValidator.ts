import type { DatasetCache, Destination, Hotel, Restaurant, Activity, Attraction } from "./DatasetTypes.js";

export interface ValidationResult {
  valid: boolean;
  warnings: string[];
}

export class DatasetValidator {
  static validate(cache: DatasetCache): ValidationResult {
    const warnings: string[] = [];

    const destIds = new Set<string>();
    const hotelIds = new Set<string>();
    const restaurantIds = new Set<string>();
    const activityIds = new Set<string>();
    const attractionIds = new Set<string>();

    // ── Destinations ──────────────────────────────────────────────────────
    const validatedDestinations: Destination[] = [];
    for (const d of cache.destinations) {
      if (!d.id || !d.slug || !d.name) {
        warnings.push(`[Destinations] Skipping record missing required fields (id/slug/name): ${JSON.stringify(d).substring(0, 80)}`);
        continue;
      }
      if (destIds.has(d.id)) {
        warnings.push(`[Destinations] Duplicate id "${d.id}" — skipping duplicate`);
        continue;
      }
      if (d.latitude !== undefined && (isNaN(Number(d.latitude)) || Number(d.latitude) < -90 || Number(d.latitude) > 90)) {
        warnings.push(`[Destinations] Invalid latitude on "${d.id}": ${d.latitude}`);
      }
      if (d.longitude !== undefined && (isNaN(Number(d.longitude)) || Number(d.longitude) < -180 || Number(d.longitude) > 180)) {
        warnings.push(`[Destinations] Invalid longitude on "${d.id}": ${d.longitude}`);
      }
      destIds.add(d.id);
      validatedDestinations.push(d);
    }
    cache.destinations = validatedDestinations;

    // ── Hotels ────────────────────────────────────────────────────────────
    const validatedHotels: Hotel[] = [];
    for (const h of cache.hotels) {
      if (!h.id) { warnings.push(`[Hotels] Skipping record missing id`); continue; }
      if (hotelIds.has(h.id)) { warnings.push(`[Hotels] Duplicate id "${h.id}" — skipping`); continue; }
      if (h.destination_id && !destIds.has(h.destination_id)) {
        warnings.push(`[Hotels] Hotel "${h.id}" references unknown destination "${h.destination_id}" — skipping`);
        continue;
      }
      if (h.price_per_night_inr !== undefined && isNaN(Number(h.price_per_night_inr))) {
        warnings.push(`[Hotels] Hotel "${h.id}" has non-numeric price_per_night_inr: ${h.price_per_night_inr}`);
      }
      hotelIds.add(h.id);
      validatedHotels.push(h);
    }
    cache.hotels = validatedHotels;

    // ── Restaurants ───────────────────────────────────────────────────────
    const validatedRestaurants: Restaurant[] = [];
    for (const r of cache.restaurants) {
      if (!r.id) { warnings.push(`[Restaurants] Skipping record missing id`); continue; }
      if (restaurantIds.has(r.id)) { warnings.push(`[Restaurants] Duplicate id "${r.id}" — skipping`); continue; }
      if (r.destination_id && !destIds.has(r.destination_id)) {
        warnings.push(`[Restaurants] Restaurant "${r.id}" references unknown destination "${r.destination_id}" — skipping`);
        continue;
      }
      restaurantIds.add(r.id);
      validatedRestaurants.push(r);
    }
    cache.restaurants = validatedRestaurants;

    // ── Activities ────────────────────────────────────────────────────────
    const validatedActivities: Activity[] = [];
    for (const a of cache.activities) {
      if (!a.id) { warnings.push(`[Activities] Skipping record missing id`); continue; }
      if (activityIds.has(a.id)) { warnings.push(`[Activities] Duplicate id "${a.id}" — skipping`); continue; }
      if (a.destination_id && !destIds.has(a.destination_id)) {
        warnings.push(`[Activities] Activity "${a.id}" references unknown destination "${a.destination_id}" — skipping`);
        continue;
      }
      activityIds.add(a.id);
      validatedActivities.push(a);
    }
    cache.activities = validatedActivities;

    // ── Attractions ───────────────────────────────────────────────────────
    const validatedAttractions: Attraction[] = [];
    for (const a of cache.attractions) {
      if (!a.id) { warnings.push(`[Attractions] Skipping record missing id`); continue; }
      if (attractionIds.has(a.id)) { warnings.push(`[Attractions] Duplicate id "${a.id}" — skipping`); continue; }
      if (a.destination_id && !destIds.has(a.destination_id)) {
        warnings.push(`[Attractions] Attraction "${a.id}" references unknown destination "${a.destination_id}" — skipping`);
        continue;
      }
      attractionIds.add(a.id);
      validatedAttractions.push(a);
    }
    cache.attractions = validatedAttractions;

    // ── Routes ────────────────────────────────────────────────────────────
    for (const r of cache.routeCosts) {
      if (!r.id || !r.from_city || !r.to_city) {
        warnings.push(`[Routes] Route missing required fields: ${JSON.stringify(r).substring(0, 80)}`);
      }
    }

    return { valid: true, warnings };
  }
}
