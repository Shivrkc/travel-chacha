import { DatasetService } from "./DatasetService.js";
import type { Hotel } from "./DatasetTypes.js";

export const HotelService = {
  getHotelsByDestination(destinationId: string): Hotel[] {
    return DatasetService.hotels.filter(
      (h) => h.destination_id === destinationId
    );
  },

  getBudgetHotels(destinationId?: string): Hotel[] {
    return DatasetService.hotels.filter(
      (h) =>
        h.category === "budget" &&
        (!destinationId || h.destination_id === destinationId)
    );
  },

  getMidRangeHotels(destinationId?: string): Hotel[] {
    return DatasetService.hotels.filter(
      (h) =>
        h.category === "mid_range" &&
        (!destinationId || h.destination_id === destinationId)
    );
  },

  getLuxuryHotels(destinationId?: string): Hotel[] {
    return DatasetService.hotels.filter(
      (h) =>
        h.category === "luxury" &&
        (!destinationId || h.destination_id === destinationId)
    );
  },

  getTopRated(destinationId: string, limit = 5): Hotel[] {
    return DatasetService.hotels
      .filter((h) => h.destination_id === destinationId)
      .sort((a, b) => parseFloat(b.rating ?? "0") - parseFloat(a.rating ?? "0"))
      .slice(0, limit);
  },

  getByCategory(destinationId: string): {
    budget: Hotel[];
    mid_range: Hotel[];
    luxury: Hotel[];
  } {
    const all = this.getHotelsByDestination(destinationId);
    return {
      budget: all.filter((h) => h.category === "budget"),
      mid_range: all.filter((h) => h.category === "mid_range"),
      luxury: all.filter((h) => h.category === "luxury"),
    };
  },
};
