import { DatasetService } from "./DatasetService.js";
import type { HiddenGem, GemEntry } from "./DatasetTypes.js";

export const HiddenGemService = {
  getHiddenGems(destinationId: string): GemEntry[] {
    return (
      DatasetService.hiddenGems.find((g) => g.destination_id === destinationId)
        ?.gems ?? []
    );
  },

  getHiddenGemRecord(destinationId: string): HiddenGem | null {
    return (
      DatasetService.hiddenGems.find(
        (g) => g.destination_id === destinationId
      ) ?? null
    );
  },
};
