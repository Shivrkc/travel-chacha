import { DestinationKnowledge } from "../models/DestinationKnowledge.js";

function normalizeDestinationKey(destination: string): string {
  const normalized = String(destination ?? "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[’'.,()]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  // Keep the legacy `andaman` destination id compatible with the
  // canonical knowledge-folder name used by the expanded dataset.
  if (normalized === "andaman" || normalized === "andaman-islands") {
    return "andaman-and-nicobar-islands";
  }

  return normalized;
}

export const DestinationKnowledgeService = {
  /**
   * Get all knowledge documents for a destination.
   *
   * Dataset folders use stable slug keys (for example `leh-ladakh`),
   * while the trip form can send the human-readable name (`Leh Ladakh`).
   * Normalize both forms to the same key so verified knowledge is not
   * missed because of a space/hyphen mismatch.
   */
  async getByDestination(destination: string) {
    const destinationKey = normalizeDestinationKey(destination);

    return DestinationKnowledge.find({
      destination: destinationKey,
      status: "active",
    })
      .sort({ sourceFile: 1 })
      .lean();
  },

  /**
   * Get a specific section from all knowledge documents.
   *
   * Examples:
   *   itinerary
   *   expenses
   *   practical_information
   *   claims
   *   destinations
   */
  async getByCategory(destination: string, category: string) {
    const documents = await DestinationKnowledge.find({
      destination: normalizeDestinationKey(destination),
      status: "active",
    })
      .sort({ sourceFile: 1 })
      .lean();

    return documents
      .map((doc) => ({
        sourceFile: doc.sourceFile,
        sourceType: doc.sourceType,
        destination: doc.destination,
        data: doc.data?.[category],
      }))
      .filter(
        (item) =>
          item.data !== undefined &&
          item.data !== null
      );
  },

  /**
   * Get one source JSON document.
   */
  async getSource(
    destination: string,
    sourceFile: string
  ) {
    return DestinationKnowledge.findOne({
      destination: normalizeDestinationKey(destination),
      sourceFile,
      status: "active",
    }).lean();
  },

  /**
   * Count knowledge documents for a destination.
   */
  async getCount(destination: string) {
    return DestinationKnowledge.countDocuments({
      destination: normalizeDestinationKey(destination),
      status: "active",
    });
  },

  /**
   * Build a compact AI-ready context for a destination.
   *
   * This extracts only useful sections instead of sending
   * the complete MongoDB documents to the AI.
   */
  async getAIContext(destination: string) {
    const documents = await this.getByDestination(destination);

    return {
      destination: destination.toLowerCase().trim(),

      sources: documents.map((doc) => ({
        sourceFile: doc.sourceFile,
        sourceType: doc.sourceType,
      })),

      destinations: documents.flatMap(
        (doc) => doc.data?.destinations ?? []
      ),

      itineraries: documents.flatMap(
        (doc) => doc.data?.itinerary ?? []
      ),

      expenses: documents.flatMap(
        (doc) => doc.data?.expenses ?? []
      ),

      practicalInformation: documents.flatMap(
        (doc) => doc.data?.practical_information ?? []
      ),

      claims: documents.flatMap(
        (doc) => doc.data?.claims ?? []
      ),
    };
  },
};