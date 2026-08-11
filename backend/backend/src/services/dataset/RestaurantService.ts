import { DatasetService } from "./DatasetService.js";
import type { Restaurant } from "./DatasetTypes.js";

export const RestaurantService = {
  getRestaurants(destinationId: string): Restaurant[] {
    return DatasetService.restaurants.filter(
      (r) => r.destination_id === destinationId
    );
  },

  filterCuisine(destinationId: string, cuisine: string): Restaurant[] {
    const lower = cuisine.toLowerCase();
    return DatasetService.restaurants.filter(
      (r) =>
        r.destination_id === destinationId &&
        r.cuisine?.toLowerCase().includes(lower)
    );
  },

  topRated(destinationId: string, limit = 10): Restaurant[] {
    return DatasetService.restaurants
      .filter((r) => r.destination_id === destinationId)
      .sort((a, b) => parseFloat(b.rating ?? "0") - parseFloat(a.rating ?? "0"))
      .slice(0, limit);
  },

  vegFriendly(destinationId: string): Restaurant[] {
    return DatasetService.restaurants.filter(
      (r) =>
        r.destination_id === destinationId &&
        r.veg_friendly?.toLowerCase() === "true"
    );
  },
};
