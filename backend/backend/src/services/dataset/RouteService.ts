import { DatasetService } from "./DatasetService.js";

import type { Route, RouteCostEstimate } from "./DatasetTypes.js";

/**
 * Normalize city names only for safe exact comparison.
 *
 * Example:
 * "Mumbai"      -> "mumbai"
 * " MUMBAI "    -> "mumbai"
 * "New Delhi"   -> "newdelhi"
 *
 * IMPORTANT:
 * We intentionally DO NOT use includes() here.
 * A route must match both origin and destination exactly.
 */
function normalize(city: string): string {
  return String(city ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
}

/**
 * Find an EXACT route from the dataset.
 *
 * Example:
 * Mumbai -> Goa
 * will match only:
 *   from_city = Mumbai
 *   to_city   = Goa
 *
 * It will NOT match:
 *   Mumbai -> Manali
 * Delhi  -> Goa
 * Delhi  -> Rishikesh
 * etc.
 */
export const RouteService = {
  findRoute(fromCity: string, toCity: string): Route | null {
    const from = normalize(fromCity);
    const to = normalize(toCity);

    if (!from || !to) {
      return null;
    }

    return (
      DatasetService.routeCosts.find((route) => {
        const routeFrom = normalize(route.from_city);
        const routeTo = normalize(route.to_city);

        return routeFrom === from && routeTo === to;
      }) ?? null
    );
  },

  /**
   * Get flight cost ONLY when the exact route exists.
   */
  flightCost(
    fromCity: string,
    toCity: string
  ): RouteCostEstimate | null {
    const route = this.findRoute(fromCity, toCity);

    if (!route) {
      return null;
    }

    return route.flight_cost_estimate ?? null;
  },

  /**
   * Get train cost ONLY when the exact route exists.
   */
  trainCost(
    fromCity: string,
    toCity: string
  ): RouteCostEstimate | null {
    const route = this.findRoute(fromCity, toCity);

    if (!route) {
      return null;
    }

    return route.train_cost_estimate ?? null;
  },

  /**
   * Get bus cost ONLY when the exact route exists.
   */
  busCost(
    fromCity: string,
    toCity: string
  ): RouteCostEstimate | null {
    const route = this.findRoute(fromCity, toCity);

    if (!route) {
      return null;
    }

    return route.bus_cost_estimate ?? null;
  },

  /**
   * Get travel duration ONLY from the exact route.
   */
  travelDuration(
    fromCity: string,
    toCity: string
  ): string | null {
    const route = this.findRoute(fromCity, toCity);

    if (!route) {
      return null;
    }

    return route.approximate_travel_time ?? null;
  },

  /**
   * Return all routes that START from the requested city.
   *
   * This is intentionally exact for the origin city.
   * It is used for route discovery, not for selecting
   * a price for a different destination.
   */
  getRoutesFrom(fromCity: string): Route[] {
    const from = normalize(fromCity);

    if (!from) {
      return [];
    }

    return DatasetService.routeCosts.filter((route) => {
      return normalize(route.from_city) === from;
    });
  },
};
