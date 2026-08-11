import { DatasetService } from "./DatasetService.js";
import type { Route, RouteCostEstimate } from "./DatasetTypes.js";

function normalize(city: string): string {
  return city.toLowerCase().replace(/\s+/g, "");
}

export const RouteService = {
  findRoute(fromCity: string, toCity: string): Route | null {
    const from = normalize(fromCity);
    const to = normalize(toCity);
    return (
      DatasetService.routeCosts.find((r) => {
        const fc = normalize(r.from_city);
        const tc = normalize(r.to_city);
        return (
          (fc.includes(from) || from.includes(fc)) &&
          (tc.includes(to) || to.includes(tc))
        );
      }) ?? null
    );
  },

  flightCost(fromCity: string, toCity: string): RouteCostEstimate | null {
    return this.findRoute(fromCity, toCity)?.flight_cost_estimate ?? null;
  },

  trainCost(fromCity: string, toCity: string): RouteCostEstimate | null {
    return this.findRoute(fromCity, toCity)?.train_cost_estimate ?? null;
  },

  busCost(fromCity: string, toCity: string): RouteCostEstimate | null {
    return this.findRoute(fromCity, toCity)?.bus_cost_estimate ?? null;
  },

  travelDuration(fromCity: string, toCity: string): string | null {
    return this.findRoute(fromCity, toCity)?.approximate_travel_time ?? null;
  },

  getRoutesFrom(fromCity: string): Route[] {
    const from = normalize(fromCity);
    return DatasetService.routeCosts.filter((r) => {
      const fc = normalize(r.from_city);
      return fc.includes(from) || from.includes(fc);
    });
  },
};
