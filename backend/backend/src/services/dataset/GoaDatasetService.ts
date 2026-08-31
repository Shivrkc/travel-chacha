import fs from "fs";
import path from "path";
import { DatasetConfig } from "./DatasetConfig.js";

export interface GoaSourceFile {
  fileName: string;
  data: any;
}

export interface GoaKnowledge {
  destination: {
    id: string;
    slug: string;
    name: string;
    state: string;
    country: string;
    description?: string;
    best_time_to_visit?: string;
    ideal_trip_duration?: string;
    nearest_airport?: string;
    nearest_railway_station?: string;
    languages?: string[];
    emergency_contacts?: Record<string, string>;
    daily_costs?: Record<string, any>;
    [key: string]: any;
  };

  sourceFiles: GoaSourceFile[];

  destinations: any[];
  itineraries: any[];
  expenses: any[];
  practicalInformation: any[];
  claims: any[];
  promotionalOffers: any[];
}

let _loaded = false;
let _files: GoaSourceFile[] = [];
let _knowledge: GoaKnowledge | null = null;

function extractArray(data: any, key: string): any[] {
  const value = data?.[key];
  return Array.isArray(value) ? value : [];
}

function extractGoaDestination(data: any): any | null {
  const destinations = extractArray(data, "destinations");

  const goa = destinations.find((destination) => {
    const name = String(destination?.name ?? "")
      .trim()
      .toLowerCase();

    const slug = String(destination?.slug ?? "")
      .trim()
      .toLowerCase();

    const id = String(destination?.id ?? "")
      .trim()
      .toLowerCase();

    return (
      name === "goa" ||
      slug === "goa" ||
      id === "goa"
    );
  });

  return goa ?? null;
}

function extractGoaSummary(data: any): any | null {
  const summary = data?.goa_trip_summary;

  if (!summary || typeof summary !== "object") {
    return null;
  }

  return summary;
}

function buildBaseDestination(): GoaKnowledge["destination"] {
  return {
    id: "goa",
    slug: "goa",
    name: "Goa",
    state: "Goa",
    country: "India",
  };
}

function mergeDestination(
  current: GoaKnowledge["destination"],
  incoming: any
): GoaKnowledge["destination"] {
  if (!incoming || typeof incoming !== "object") {
    return current;
  }

  const result = {
    ...current,
  };

  for (const [key, value] of Object.entries(incoming)) {
    if (value === null || value === undefined) continue;

    if (Array.isArray(value)) {
      if (value.length > 0) {
        (result as any)[key] = value;
      }
      continue;
    }

    if (typeof value === "object") {
      const existing = (result as any)[key];

      (result as any)[key] = {
        ...(existing && typeof existing === "object" ? existing : {}),
        ...value,
      };

      continue;
    }

    (result as any)[key] = value;
  }

  return result;
}

export const GoaDatasetService = {
  async load(): Promise<void> {
    if (_loaded) {
      console.log("[GoaDatasetService] Already loaded — skipping.");
      return;
    }

    const goaPath = path.join(
      DatasetConfig.datasetPath,
      "goa"
    );

    console.log(
      "[GoaDatasetService] Loading Goa dataset from:"
    );
    console.log(goaPath);

    if (!fs.existsSync(goaPath)) {
      console.error(
        `[GoaDatasetService] Goa folder not found: ${goaPath}`
      );

      _loaded = true;
      return;
    }

    const files = fs
      .readdirSync(goaPath)
      .filter((file) =>
        file.toLowerCase().endsWith(".json")
      )
      .sort((a, b) =>
        a.localeCompare(b, undefined, {
          numeric: true,
        })
      );

    console.log(
      `[GoaDatasetService] Found ${files.length} JSON files.`
    );

    const sourceFiles: GoaSourceFile[] = [];

    let destination = buildBaseDestination();

    const destinations: any[] = [];
    const itineraries: any[] = [];
    const expenses: any[] = [];
    const practicalInformation: any[] = [];
    const claims: any[] = [];
    const promotionalOffers: any[] = [];

    for (const fileName of files) {
      const filePath = path.join(
        goaPath,
        fileName
      );

      try {
        const raw = fs.readFileSync(
          filePath,
          "utf8"
        );

        const data = JSON.parse(raw);

        sourceFiles.push({
          fileName,
          data,
        });

        // Standard schema used by most Goa files
        const fileDestinations = extractArray(
          data,
          "destinations"
        );

        destinations.push(
          ...fileDestinations.map((item) => ({
            ...item,
            source_file: fileName,
          }))
        );

        const fileItineraries = extractArray(
          data,
          "itinerary"
        );

        itineraries.push(
          ...fileItineraries.map((item) => ({
            ...item,
            source_file: fileName,
          }))
        );

        const fileExpenses = extractArray(
          data,
          "expenses"
        );

        expenses.push(
          ...fileExpenses.map((item) => ({
            ...item,
            source_file: fileName,
          }))
        );

        const filePracticalInformation =
          extractArray(
            data,
            "practical_information"
          );

        practicalInformation.push(
          ...filePracticalInformation.map(
            (item) => ({
              ...item,
              source_file: fileName,
            })
          )
        );

        const fileClaims = extractArray(
          data,
          "claims"
        );

        claims.push(
          ...fileClaims.map((item) => ({
            ...item,
            source_file: fileName,
          }))
        );

        const filePromotionalOffers =
          extractArray(
            data,
            "promotional_offers"
          );

        promotionalOffers.push(
          ...filePromotionalOffers.map(
            (item) => ({
              ...item,
              source_file: fileName,
            })
          )
        );

        // Pick the Goa destination information
        // from the standard schema.
        const goaDestination =
          extractGoaDestination(data);

        if (goaDestination) {
          destination = mergeDestination(
            destination,
            goaDestination
          );
        }

        // Handle goa9.json's different structure.
        const goaSummary =
          extractGoaSummary(data);

        if (goaSummary) {
          destination = mergeDestination(
            destination,
            goaSummary
          );
        }

        console.log(
          `[GoaDatasetService] ✓ Loaded ${fileName}`
        );
      } catch (error) {
        console.error(
          `[GoaDatasetService] ✗ Failed to load ${fileName}:`,
          error
        );
      }
    }

    _files = sourceFiles;

    _knowledge = {
      destination,
      sourceFiles,
      destinations,
      itineraries,
      expenses,
      practicalInformation,
      claims,
      promotionalOffers,
    };

    _loaded = true;

    console.log(
      `[GoaDatasetService] Successfully loaded ${_files.length}/${files.length} files.`
    );

    console.log(
      `[GoaDatasetService] Normalized data:`
    );

    console.log(
      `  destinations: ${destinations.length}`
    );

    console.log(
      `  itineraries: ${itineraries.length}`
    );

    console.log(
      `  expenses: ${expenses.length}`
    );

    console.log(
      `  practicalInformation: ${practicalInformation.length}`
    );

    console.log(
      `  claims: ${claims.length}`
    );

    console.log(
      `  promotionalOffers: ${promotionalOffers.length}`
    );
  },

  isLoaded(): boolean {
    return _loaded;
  },

  getAll(): ReadonlyArray<GoaSourceFile> {
    return _files;
  },

  getCount(): number {
    return _files.length;
  },

  getByFileName(
    fileName: string
  ): GoaSourceFile | null {
    return (
      _files.find(
        (file) =>
          file.fileName.toLowerCase() ===
          fileName.toLowerCase()
      ) ?? null
    );
  },

  getKnowledge(): GoaKnowledge | null {
    return _knowledge;
  },

  getDestination(): GoaKnowledge["destination"] | null {
    return _knowledge?.destination ?? null;
  },

  getExpenses(): ReadonlyArray<any> {
    return _knowledge?.expenses ?? [];
  },

  getItineraries(): ReadonlyArray<any> {
    return _knowledge?.itineraries ?? [];
  },

  getPracticalInformation(): ReadonlyArray<any> {
    return (
      _knowledge?.practicalInformation ?? []
    );
  },

  getClaims(): ReadonlyArray<any> {
    return _knowledge?.claims ?? [];
  },

  getPromotionalOffers(): ReadonlyArray<any> {
    return (
      _knowledge?.promotionalOffers ?? []
    );
  },
};