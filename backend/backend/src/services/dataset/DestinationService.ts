import { DatasetService } from "./DatasetService.js";
import type { Destination } from "./DatasetTypes.js";

function normalizeDestinationLookup(value: string): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[’'.,()]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function matchesDestinationLookup(destination: Destination, rawQuery: string): boolean {
  const query = normalizeDestinationLookup(rawQuery);
  if (!query) return false;

  const candidates = [
    destination.id,
    destination.slug,
    destination.name,
    ...((destination as any).search_aliases ?? []),
  ];

  return candidates.some((candidate) =>
    normalizeDestinationLookup(String(candidate ?? "")) === query
  );
}

export const DestinationService = {
  findById(id: string): Destination | null {
    return DatasetService.destinations.find((d) => d.id === id) ?? null;
  },

  findBySlug(slug: string): Destination | null {
    return DatasetService.destinations.find((d) => d.slug === slug) ?? null;
  },

  /** Find by id, slug, canonical name, or an explicitly declared search alias. */
  findByIdOrSlug(idOrSlug: string): Destination | null {
    return DatasetService.destinations.find((d) =>
      matchesDestinationLookup(d, idOrSlug)
    ) ?? null;
  },

  findByName(name: string): Destination | null {
    return DatasetService.destinations.find((d) =>
      matchesDestinationLookup(d, name)
    ) ?? null;
  },

  findByState(state: string): Destination[] {
    const lower = state.toLowerCase();
    return DatasetService.destinations.filter((d) =>
      d.state?.toLowerCase().includes(lower)
    );
  },

  search(query: string): Destination[] {
    const lower = String(query ?? "").trim().toLowerCase();
    if (!lower) return [...DatasetService.destinations];
    const normalizedQuery = normalizeDestinationLookup(query);

    return DatasetService.destinations.filter((d) => {
      const aliases = [d.name, d.id, d.slug, ...((d as any).search_aliases ?? [])]
        .map((value) => String(value ?? "").toLowerCase());

      return (
        aliases.some((value) => value.includes(lower)) ||
        aliases.some((value) => normalizeDestinationLookup(value).includes(normalizedQuery)) ||
        d.state?.toLowerCase().includes(lower) ||
        d.tagline?.toLowerCase().includes(lower) ||
        d.description?.toLowerCase().includes(lower)
      );
    });
  },

  getNearbyDestinations(destId: string, radiusKm = 500): Destination[] {
    const origin = DatasetService.destinations.find((d) => d.id === destId);
    if (!origin || origin.latitude == null || origin.longitude == null) return [];

    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;

    return DatasetService.destinations.filter((d) => {
      if (d.id === destId || d.latitude == null || d.longitude == null) return false;
      const dLat = toRad(Number(d.latitude) - Number(origin.latitude));
      const dLon = toRad(Number(d.longitude) - Number(origin.longitude));
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(Number(origin.latitude))) *
          Math.cos(toRad(Number(d.latitude))) *
          Math.sin(dLon / 2) ** 2;
      const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return distance <= radiusKm;
    });
  },

  getAll(): ReadonlyArray<Destination> {
    return DatasetService.destinations;
  },
};
