import { DatasetService } from "./DatasetService.js";
import type { Activity } from "./DatasetTypes.js";

export const ActivityService = {
  getActivities(destinationId: string): Activity[] {
    return DatasetService.activities.filter(
      (a) => a.destination_id === destinationId
    );
  },

  familyActivities(destinationId: string): Activity[] {
    return DatasetService.activities.filter(
      (a) =>
        a.destination_id === destinationId &&
        (a.category?.toLowerCase().includes("family") ||
          parseInt(a.min_age ?? "0") <= 5)
    );
  },

  adventureActivities(destinationId: string): Activity[] {
    return DatasetService.activities.filter(
      (a) =>
        a.destination_id === destinationId &&
        (a.category?.toLowerCase().includes("adventure") ||
          a.difficulty?.toLowerCase() === "hard")
    );
  },

  budgetActivities(destinationId: string, maxPrice = 500): Activity[] {
    return DatasetService.activities.filter(
      (a) =>
        a.destination_id === destinationId &&
        parseFloat(a.price_per_person_inr ?? "0") <= maxPrice
    );
  },

  getAttractions(destinationId: string) {
    return DatasetService.attractions.filter(
      (a) => a.destination_id === destinationId
    );
  },

  topRatedAttractions(destinationId: string, limit = 10) {
    return DatasetService.attractions
      .filter((a) => a.destination_id === destinationId)
      .sort((a, b) => parseFloat(b.rating ?? "0") - parseFloat(a.rating ?? "0"))
      .slice(0, limit);
  },
};
