import { ApiUsage } from "../models/ApiUsage.js";
import { AirportCache } from "../models/AirportCache.js";

const RAPIDAPI_HOST = "sky-scrapper.p.rapidapi.com";
const MONTHLY_LIMIT = Number(process.env.RAPIDAPI_MONTHLY_LIMIT || 100);
const MIN_GAP_MS = 2000; // minimum time between ANY two Sky Scrapper calls, server-wide

function currentPeriodKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

// Increments and checks quota for ONE real outbound call to Sky Scrapper.
// This must wrap every actual network request - not just once per logical
// search - or the tracked count silently drifts from what RapidAPI is
// actually billing/limiting you on.
async function tryConsumeQuota(): Promise<{ allowed: boolean; used: number; limit: number }> {
  const periodKey = currentPeriodKey();
  const doc = await ApiUsage.findOneAndUpdate(
    { apiName: "sky_scrapper", periodKey },
    { $inc: { count: 1 } },
    { upsert: true, new: true }
  );

  if (doc.count > MONTHLY_LIMIT) {
    await ApiUsage.updateOne({ apiName: "sky_scrapper", periodKey }, { $inc: { count: -1 } });
    return { allowed: false, used: doc.count - 1, limit: MONTHLY_LIMIT };
  }

  return { allowed: true, used: doc.count, limit: MONTHLY_LIMIT };
}

// Cheap read-only check - use this for an early bail-out in a controller
// BEFORE attempting any real calls, so a search that's already over quota
// doesn't even start (no wasted airport lookups, no wasted queue time).
export async function getQuotaStatus(): Promise<{ used: number; limit: number }> {
  const periodKey = currentPeriodKey();
  const doc = await ApiUsage.findOne({ apiName: "sky_scrapper", periodKey });
  return { used: doc?.count || 0, limit: MONTHLY_LIMIT };
}

export function hasRapidApiKey(): boolean {
  return !!process.env.RAPIDAPI_KEY;
}

// --- Global serialization queue ---
// Every single Sky Scrapper call in the whole process (regardless of which
// request/user triggered it) goes through this chain, one at a time, with a
// guaranteed minimum gap. This is what actually prevents 429s when multiple
// users/tabs search hotels and flights around the same time - per-request
// delays alone don't protect against overlapping requests from elsewhere.
let requestChain: Promise<void> = Promise.resolve();
let lastCallAt = 0;

function scheduleCall<T>(fn: () => Promise<T>): Promise<T> {
  const runner = requestChain.then(async () => {
    const waitFor = Math.max(0, MIN_GAP_MS - (Date.now() - lastCallAt));
    if (waitFor > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitFor));
    }
    lastCallAt = Date.now();
  });

  // Chain the next call's wait-turn onto this one, regardless of whether
  // this particular call succeeds or fails, so one failure can't jam the queue.
  requestChain = runner.catch(() => {});

  return runner.then(fn);
}

async function callSkyScrapperRaw(path: string, params: Record<string, string | number>): Promise<any> {
  // Quota is checked and incremented HERE, right before the real network
  // call - this is the only place that should touch the counter, so it
  // always matches exactly how many requests actually went to RapidAPI.
  const quota = await tryConsumeQuota();
  if (!quota.allowed) {
    throw new Error(`Sky Scrapper monthly quota reached (${quota.used}/${quota.limit})`);
  }

  const query = new URLSearchParams(params as Record<string, string>).toString();
  const res = await fetch(`https://${RAPIDAPI_HOST}${path}?${query}`, {
    headers: {
      "X-RapidAPI-Key": process.env.RAPIDAPI_KEY as string,
      "X-RapidAPI-Host": RAPIDAPI_HOST,
    },
  });

  if (!res.ok) {
    throw new Error(`Sky Scrapper API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

function callSkyScrapper(path: string, params: Record<string, string | number>): Promise<any> {
  return scheduleCall(() => callSkyScrapperRaw(path, params));
}

export async function searchAirport(query: string): Promise<any> {
  return callSkyScrapper("/api/v1/flights/searchAirport", { query, locale: "en-US" });
}

function pickAirportEntry(data: any[]): any {
  if (!Array.isArray(data)) return null;
  return data.find((d) => d?.navigation?.entityType === "AIRPORT") || data[0];
}

// Resolves a city/airport name to { skyId, entityId }, using a permanent
// cache first. Airport codes are static, so once "mumbai" is resolved it
// never needs to call Sky Scrapper again for that query - this is what
// eliminates 2 of the 3 real API calls a flight search used to cost, for
// every repeat search of a city anyone has already searched before.
export async function resolveAirport(rawQuery: string): Promise<{ skyId: string; entityId: string; name?: string } | null> {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return null;

  const cached = await AirportCache.findOne({ query });
  if (cached) {
    return { skyId: cached.skyId, entityId: cached.entityId, name: cached.name };
  }

  const data = await searchAirport(query);
  const place = pickAirportEntry(data?.data);
  const params = place?.navigation?.relevantFlightParams;
  if (!params?.skyId || !params?.entityId) {
    return null;
  }

  await AirportCache.findOneAndUpdate(
    { query },
    { query, skyId: params.skyId, entityId: params.entityId, name: place?.navigation?.localizedName },
    { upsert: true }
  );

  return { skyId: params.skyId, entityId: params.entityId, name: place?.navigation?.localizedName };
}

export async function searchFlightsRaw(params: {
  originSkyId: string;
  destinationSkyId: string;
  originEntityId: string;
  destinationEntityId: string;
  date: string;
  adults: number;
}): Promise<any> {
  return callSkyScrapper("/api/v2/flights/searchFlights", {
    originSkyId: params.originSkyId,
    destinationSkyId: params.destinationSkyId,
    originEntityId: params.originEntityId,
    destinationEntityId: params.destinationEntityId,
    date: params.date,
    cabinClass: "economy",
    adults: params.adults,
    sortBy: "best",
    currency: "INR",
    countryCode: "IN",
    market: "en-IN",
  });
}

export async function searchHotelDestination(query: string): Promise<any> {
  return callSkyScrapper("/api/v1/hotels/searchDestinationOrHotel", { query });
}

export async function searchHotelsRaw(params: {
  entityId: string;
  checkin: string;
  checkout: string;
  adults: number;
}): Promise<any> {
  return callSkyScrapper("/api/v1/hotels/searchHotels", {
    entityId: params.entityId,
    checkin: params.checkin,
    checkout: params.checkout,
    adults: params.adults,
    currency: "INR",
    market: "en-IN",
    countryCode: "IN",
  });
}