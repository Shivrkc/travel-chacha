import { DatasetService } from "./DatasetService.js";
import type { Festival, FestivalEntry } from "./DatasetTypes.js";

export const FestivalService = {
  getFestivals(destinationId: string): FestivalEntry[] {
    return (
      DatasetService.festivals.find((f) => f.destination_id === destinationId)
        ?.festivals ?? []
    );
  },

  getFestivalRecord(destinationId: string): Festival | null {
    return (
      DatasetService.festivals.find((f) => f.destination_id === destinationId) ??
      null
    );
  },

  getFestivalsByMonth(destinationId: string, month: string): FestivalEntry[] {
    const lower = month.toLowerCase();
    return this.getFestivals(destinationId).filter((f) =>
      f.month?.toLowerCase().includes(lower)
    );
  },
};
