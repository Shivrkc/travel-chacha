import { DatasetService } from "./DatasetService.js";
import type { FAQ, FAQEntry } from "./DatasetTypes.js";

export const FAQService = {
  getFAQs(destinationId: string, limit?: number): FAQEntry[] {
    const entries =
      DatasetService.faqs.find((f) => f.destination_id === destinationId)
        ?.faqs ?? [];
    return limit ? entries.slice(0, limit) : entries;
  },

  getFAQRecord(destinationId: string): FAQ | null {
    return (
      DatasetService.faqs.find((f) => f.destination_id === destinationId) ?? null
    );
  },

  searchFAQs(destinationId: string, query: string): FAQEntry[] {
    const lower = query.toLowerCase();
    return this.getFAQs(destinationId).filter(
      (f) =>
        f.question?.toLowerCase().includes(lower) ||
        f.answer?.toLowerCase().includes(lower)
    );
  },
};
