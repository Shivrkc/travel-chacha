/**
 * DatasetService.ts
 * ─────────────────
 * Loads every JSON and CSV file from the dataset folder exactly ONCE at
 * server startup, validates them, and exposes read-only getters.
 *
 * No request should ever trigger a file read. All data is served from
 * the in-memory cache populated during DatasetService.load().
 */

import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";
import { DatasetConfig } from "./DatasetConfig.js";
import { DatasetValidator } from "./DatasetValidator.js";
import type {
  DatasetCache,
  Destination,
  Hotel,
  Restaurant,
  Activity,
  Attraction,
  Route,
  Weather,
  PackingGuide,
  Shopping,
  Festival,
  FAQ,
  HiddenGem,
  LocalFood,
  FreePlace,
} from "./DatasetTypes.js";

// ── Internal state ───────────────────────────────────────────────────────────

let _loaded = false;
let _cache: DatasetCache = {
  destinations: [],
  hotels: [],
  restaurants: [],
  activities: [],
  attractions: [],
  routeCosts: [],
  weather: [],
  packingGuides: [],
  shopping: [],
  festivals: [],
  faqs: [],
  hiddenGems: [],
  localFood: [],
  freePlaces: [],
};

// ── File loaders ─────────────────────────────────────────────────────────────

function loadJSON<T>(filename: string): T[] {
  const filePath = path.join(DatasetConfig.datasetPath, filename);
  if (!fs.existsSync(filePath)) {
    console.error(`[DatasetService] Missing JSON file: ${filePath}`);
    return [];
  }
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch (err) {
    console.error(`[DatasetService] Failed to parse JSON "${filename}":`, err);
    return [];
  }
}

function loadFreePlaces(filename: string): FreePlace[] {
  const filePath = path.join(
    DatasetConfig.datasetPath,
    "free_places",
    filename
  );

  if (!fs.existsSync(filePath)) {
    console.error(`[DatasetService] Missing free-place JSON file: ${filePath}`);
    return [];
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (!parsed || !Array.isArray(parsed.places)) return [];

    return parsed.places
      .filter((place: any) =>
        place &&
        String(place.id ?? "").trim() &&
        String(place.name ?? "").trim() &&
        place.freeAccess === true &&
        Number(place.entryFee ?? 0) === 0
      )
      .map((place: any) => ({
        ...place,
        destination: String(parsed.destination ?? place.destination ?? ""),
        destinationId: String(parsed.destinationId ?? place.destinationId ?? ""),
        entryFee: 0,
        sourceFile: `free_places/${filename}`,
      }));
  } catch (err) {
    console.error(`[DatasetService] Failed to parse free-place JSON "${filename}":`, err);
    return [];
  }
}

function loadCSV<T extends Record<string, string>>(filename: string): T[] {
  const filePath = path.join(DatasetConfig.datasetPath, filename);
  if (!fs.existsSync(filePath)) {
    console.error(`[DatasetService] Missing CSV file: ${filePath}`);
    return [];
  }
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    return parse(raw, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as T[];
  } catch (err) {
    console.error(`[DatasetService] Failed to parse CSV "${filename}":`, err);
    return [];
  }
}

// ── Public API ───────────────────────────────────────────────────────────────

export const DatasetService = {
  /**
   * Load, validate and cache the entire dataset.
   * Must be called once before the Express server starts.
   * Subsequent calls are no-ops.
   */
  async load(): Promise<void> {
    if (_loaded) {
      if (DatasetConfig.debugMode) console.log("[DatasetService] Already loaded — skipping.");
      return;
    }

    console.log("[DatasetService] Loading dataset from:", DatasetConfig.datasetPath);

    // ── JSON files ──────────────────────────────────────────────────────
    _cache.destinations  = loadJSON<Destination>("destinations.json");
    _cache.routeCosts    = loadJSON<Route>("route_costs.json");
    _cache.weather       = loadJSON<Weather>("weather.json");
    _cache.packingGuides = loadJSON<PackingGuide>("packing_guides.json");
    _cache.shopping      = loadJSON<Shopping>("shopping.json");
    _cache.festivals     = loadJSON<Festival>("festivals.json");
    _cache.faqs          = loadJSON<FAQ>("faqs.json");
    _cache.hiddenGems    = loadJSON<HiddenGem>("hidden_gems.json");
    _cache.localFood     = loadJSON<LocalFood>("local_food.json");

    // Free-place fillers live in their own folder and are intentionally
    // loaded separately because each file contains a { places: [] } object.
    _cache.freePlaces = [
      ...loadFreePlaces("goa.json"),
      ...loadFreePlaces("manali.json"),
      ...loadFreePlaces("meghalaya.json"),
      ...loadFreePlaces("rishikesh.json"),
      ...loadFreePlaces("leh-ladakh.json"),
      ...loadFreePlaces("andaman-nicobar-islands.json"),
      ...loadFreePlaces("agra.json"),
    ];

    // ── CSV files ───────────────────────────────────────────────────────
    _cache.hotels      = loadCSV<Hotel & Record<string, string>>("hotels.csv");
    _cache.restaurants = loadCSV<Restaurant & Record<string, string>>("restaurants.csv");
    _cache.activities  = loadCSV<Activity & Record<string, string>>("activities.csv");
    _cache.attractions = loadCSV<Attraction & Record<string, string>>("attractions.csv");

    // ── Validation ──────────────────────────────────────────────────────
    if (DatasetConfig.validationEnabled) {
      const result = DatasetValidator.validate(_cache);
      if (result.warnings.length > 0) {
        result.warnings.forEach((w) => console.warn("[DatasetValidator]", w));
      }
    }

    _loaded = true;

    console.log("[DatasetService] Dataset cached successfully:");
    console.log(`  destinations: ${_cache.destinations.length}`);
    console.log(`  hotels: ${_cache.hotels.length}`);
    console.log(`  restaurants: ${_cache.restaurants.length}`);
    console.log(`  activities: ${_cache.activities.length}`);
    console.log(`  attractions: ${_cache.attractions.length}`);
    console.log(`  routes: ${_cache.routeCosts.length}`);
    console.log(`  weather: ${_cache.weather.length}`);
    console.log(`  packingGuides: ${_cache.packingGuides.length}`);
    console.log(`  shopping: ${_cache.shopping.length}`);
    console.log(`  festivals: ${_cache.festivals.length}`);
    console.log(`  faqs: ${_cache.faqs.length}`);
    console.log(`  hiddenGems: ${_cache.hiddenGems.length}`);
    console.log(`  localFood: ${_cache.localFood.length}`);
    console.log(`  freePlaces: ${_cache.freePlaces.length}`);
  },

  isLoaded(): boolean {
    return _loaded;
  },

  // ── Read-only getters ─────────────────────────────────────────────────────

  get destinations(): ReadonlyArray<Destination> {
    return _cache.destinations;
  },
  get hotels(): ReadonlyArray<Hotel> {
    return _cache.hotels;
  },
  get restaurants(): ReadonlyArray<Restaurant> {
    return _cache.restaurants;
  },
  get activities(): ReadonlyArray<Activity> {
    return _cache.activities;
  },
  get attractions(): ReadonlyArray<Attraction> {
    return _cache.attractions;
  },
  get routeCosts(): ReadonlyArray<Route> {
    return _cache.routeCosts;
  },
  get weather(): ReadonlyArray<Weather> {
    return _cache.weather;
  },
  get packingGuides(): ReadonlyArray<PackingGuide> {
    return _cache.packingGuides;
  },
  get shopping(): ReadonlyArray<Shopping> {
    return _cache.shopping;
  },
  get festivals(): ReadonlyArray<Festival> {
    return _cache.festivals;
  },
  get faqs(): ReadonlyArray<FAQ> {
    return _cache.faqs;
  },
  get hiddenGems(): ReadonlyArray<HiddenGem> {
    return _cache.hiddenGems;
  },
  get localFood(): ReadonlyArray<LocalFood> {
    return _cache.localFood;
  },
  get freePlaces(): ReadonlyArray<FreePlace> {
    return _cache.freePlaces;
  },
};
