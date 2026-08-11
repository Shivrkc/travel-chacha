import { DatasetService } from "./DatasetService.js";
import type { LocalFood } from "./DatasetTypes.js";

export const LocalFoodService = {
  getLocalFoods(destinationId: string): LocalFood | null {
    return (
      DatasetService.localFood.find((f) => f.destination_id === destinationId) ??
      null
    );
  },

  getMustTryDishes(destinationId: string): unknown[] {
    const food = this.getLocalFoods(destinationId);
    if (!food?.traditional_dishes) return [];
    return (food.traditional_dishes as Array<{ must_try?: boolean }>).filter(
      (d) => d.must_try === true
    );
  },

  getStreetFood(destinationId: string): unknown[] {
    return this.getLocalFoods(destinationId)?.street_food ?? [];
  },

  getRegionalSweets(destinationId: string): unknown[] {
    return this.getLocalFoods(destinationId)?.regional_sweets ?? [];
  },
};
