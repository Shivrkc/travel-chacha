import { DatasetService } from "./DatasetService.js";
import type { Shopping } from "./DatasetTypes.js";

export const ShoppingService = {
  getShoppingGuide(destinationId: string): Shopping | null {
    return (
      DatasetService.shopping.find((s) => s.destination_id === destinationId) ??
      null
    );
  },
};
