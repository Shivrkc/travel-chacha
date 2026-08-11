import { DatasetService } from "./DatasetService.js";
import type { PackingGuide } from "./DatasetTypes.js";

export const PackingGuideService = {
  getPackingGuide(destinationId: string): PackingGuide | null {
    return (
      DatasetService.packingGuides.find(
        (p) => p.destination_id === destinationId
      ) ?? null
    );
  },
};
