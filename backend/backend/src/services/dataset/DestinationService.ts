import { DatasetService } from "./DatasetService.js";
import type { Destination } from "./DatasetTypes.js";

export const DestinationService = {
  findById(id: string): Destination | null {
    return DatasetService.destinations.find((d) => d.id === id) ?? null;
  },

  findBySlug(slug: string): Destination | null {
    return DatasetService.destinations.find((d) => d.slug === slug) ?? null;
  },

  /** Find by id OR slug — convenience method used by controllers */
  findByIdOrSlug(idOrSlug: string): Destination | null {
    return (
      DatasetService.destinations.find(
        (d) => d.id === idOrSlug || d.slug === idOrSlug
      ) ?? null
    );
  },

  findByName(name: string): Destination | null {
    const lower = name.toLowerCase();
    return (
      DatasetService.destinations.find((d) =>
        d.name.toLowerCase() === lower
      ) ?? null
    );
  },

  findByState(state: string): Destination[] {
    const lower = state.toLowerCase();
    return DatasetService.destinations.filter((d) =>
      d.state?.toLowerCase().includes(lower)
    );
  },

  search(query: string): Destination[] {
    const lower = query.toLowerCase();
    return DatasetService.destinations.filter(
      (d) =>
        d.name.toLowerCase().includes(lower) ||
        d.state?.toLowerCase().includes(lower) ||
        d.tagline?.toLowerCase().includes(lower) ||
        d.description?.toLowerCase().includes(lower)
    );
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
