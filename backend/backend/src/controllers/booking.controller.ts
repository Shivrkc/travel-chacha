import { Response } from "express";
import crypto from "crypto";
import { AuthedRequest } from "../middleware/auth.js";
import { PriceCache } from "../models/PriceCache.js";
import {
  getQuotaStatus,
  hasRapidApiKey,
  resolveAirport,
  searchFlightsRaw,
} from "../utils/skyScrapperClient.js";
import { xoteloSearch, xoteloList, xoteloRates } from "../utils/xoteloClient.js";

const HOTEL_CACHE_TTL_HOURS = 6; // Xotelo is free/unlimited, keep this fresh
const FLIGHT_CACHE_TTL_HOURS = 24; // Sky Scrapper quota is scarce - cache flights longer
const CACHE_VERSION = "v3"; // bump whenever cached result shape changes

function makeCacheKey(type: string, params: Record<string, any>): string {
  const raw = CACHE_VERSION + "|" + type + "|" + JSON.stringify(params, Object.keys(params).sort());
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function buildHotelFallbackLinks(destination: string, checkin: string, checkout: string, adults: number) {
  const dest = encodeURIComponent(destination);
  return [
    { provider: "Booking.com", url: `https://www.booking.com/searchresults.html?ss=${dest}&checkin=${checkin}&checkout=${checkout}&group_adults=${adults}&no_rooms=1&group_children=0` },
    { provider: "Agoda", url: `https://www.agoda.com/search?city=${dest}&checkIn=${checkin}&checkOut=${checkout}` },
    { provider: "MakeMyTrip", url: `https://www.makemytrip.com/hotels/hotel-listing/?city=${dest}&checkin=${checkin}&checkout=${checkout}` },
    { provider: "Goibibo", url: `https://www.goibibo.com/hotels/find-hotels-in-${dest}/` },
  ];
}

function buildHotelDeeplink(hotelName: string, destination: string, checkin: string, checkout: string, adults: number): string {
  const query = encodeURIComponent(`${hotelName} ${destination}`);
  return `https://www.booking.com/searchresults.html?ss=${query}&checkin=${checkin}&checkout=${checkout}&group_adults=${adults}&no_rooms=1&group_children=0`;
}

function buildFlightFallbackLinks(originCode: string, destinationCode: string, date: string) {
  const o = encodeURIComponent(originCode);
  const d = encodeURIComponent(destinationCode);
  return [
    { provider: "Google Flights", url: `https://www.google.com/travel/flights?q=Flights%20from%20${o}%20to%20${d}%20on%20${date}` },
    { provider: "Skyscanner", url: `https://www.skyscanner.co.in/transport/flights/${o.toLowerCase()}/${d.toLowerCase()}/${date.replace(/-/g, "").slice(2)}/` },
    { provider: "MakeMyTrip", url: `https://www.makemytrip.com/flight/search?itinerary=${o}-${d}-${date}&tripType=O&paxType=A-1_C-0_I-0&intl=false` },
  ];
}

function buildFlightDeeplink(originCode: string, destinationCode: string, date: string): string {
  return `https://www.google.com/travel/flights?q=Flights%20from%20${encodeURIComponent(originCode)}%20to%20${encodeURIComponent(destinationCode)}%20on%20${date}`;
}

// GET /api/booking/hotels?destination=Goa&checkin=2026-08-01&checkout=2026-08-05&adults=2
// Uses Xotelo (free, no API key, no RapidAPI quota) so hotel search never
// competes with Sky Scrapper's scarce monthly quota, which is now reserved
// entirely for flights.
export async function searchHotels(req: AuthedRequest, res: Response) {
  const destination = String(req.query.destination || "").trim();
  const checkin = String(req.query.checkin || "");
  const checkout = String(req.query.checkout || "");
  const adults = Number(req.query.adults || 1);

  if (!destination || !checkin || !checkout) {
    return res.status(400).json({ error: "destination, checkin, and checkout are required" });
  }

  const cacheKey = makeCacheKey("hotel", { destination, checkin, checkout, adults });
  const cached = await PriceCache.findOne({ searchKey: cacheKey });
  if (cached) {
    return res.json({ source: "cache", liveUnavailable: false, results: cached.results });
  }

  const fallback = buildHotelFallbackLinks(destination, checkin, checkout, adults);

  try {
    const searchData = await xoteloSearch(destination);
    console.log("Xotelo search raw:", JSON.stringify(searchData).slice(0, 1000));

    const list = searchData?.result?.list || [];
    if (!Array.isArray(list) || list.length === 0) {
      throw new Error("Xotelo search returned no matches for this destination");
    }

    // Xotelo's current response gives each list entry a hotel_key
    // (e.g. g306996-d299125) and a location_key (e.g. g306996) directly -
    // every entry returned by /search here is already a specific hotel.
    let hotelEntries: any[] = list.filter((item: any) => typeof item.hotel_key === "string");

    if (hotelEntries.length === 0) {
      const locationKey = list.find((item: any) => typeof item.location_key === "string")?.location_key;
      if (!locationKey) throw new Error("Could not resolve destination to a Xotelo location key");

      const listData = await xoteloList(locationKey, 15);
      console.log("Xotelo list raw:", JSON.stringify(listData).slice(0, 1000));
      hotelEntries = listData?.result?.list || [];
    }

    if (!Array.isArray(hotelEntries) || hotelEntries.length === 0) {
      throw new Error("No hotels found for this destination");
    }

    // Cap how many hotels we fetch live rates for - each one is a separate
    // request to Xotelo, so keep this bounded per search.
    const candidates = hotelEntries.slice(0, 10);

    const rated = await Promise.allSettled(
      candidates.map(async (hotel: any) => {
        // Xotelo's /search results use hotel_key; older docs (and possibly
        // /list) used a plain key field - accept either so this doesn't
        // silently break again if the two endpoints drift.
        const hotelKey = hotel.hotel_key ?? hotel.key;
        const ratesData = await xoteloRates(hotelKey, checkin, checkout);
        const deals = ratesData?.result?.rates || [];
        const cheapest = Array.isArray(deals) && deals.length > 0
          ? deals.reduce((min: any, d: any) => ((d.rate ?? Infinity) < (min.rate ?? Infinity) ? d : min), deals[0])
          : null;

        return {
          name: hotel.name || "Unknown Hotel",
          price: cheapest?.rate ?? null,
          currency: cheapest?.currency || "INR",
          rating: hotel.review_summary?.rating ?? null,
          image: hotel.image || null,
          deeplink: cheapest?.deal_url || hotel.url || buildHotelDeeplink(hotel.name || destination, destination, checkin, checkout, adults),
        };
      })
    );

    const results = rated
      .filter((r): r is PromiseFulfilledResult<any> => r.status === "fulfilled")
      .map((r) => r.value)
      .filter((h) => h.price != null)
      .sort((a, b) => a.price - b.price)
      .slice(0, 20);

    if (results.length === 0) {
      console.warn("Xotelo produced no priced hotels for this search - candidates were:", JSON.stringify(candidates).slice(0, 500));
    }

    await PriceCache.create({
      searchKey: cacheKey,
      type: "hotel",
      results,
      expiresAt: new Date(Date.now() + HOTEL_CACHE_TTL_HOURS * 60 * 60 * 1000),
    });

    res.json({ source: "live", liveUnavailable: results.length === 0, results, fallbackLinks: fallback });
  } catch (err) {
    console.error("Hotel search failed, serving fallback links:", err);
    res.json({ source: "fallback", liveUnavailable: true, results: [], fallbackLinks: fallback });
  }
}

// GET /api/booking/flights?origin=Mumbai&destination=Goa&date=2026-08-01&adults=1
export async function searchFlights(req: AuthedRequest, res: Response) {
  const origin = String(req.query.origin || "").trim();
  const destination = String(req.query.destination || "").trim();
  const date = String(req.query.date || "");
  const adults = Number(req.query.adults || 1);

  if (!origin || !destination || !date) {
    return res.status(400).json({ error: "origin, destination, and date are required" });
  }

  const cacheKey = makeCacheKey("flight", { origin, destination, date, adults });
  const cached = await PriceCache.findOne({ searchKey: cacheKey });
  if (cached) {
    return res.json({ source: "cache", liveUnavailable: false, results: cached.results });
  }

  let fallback = buildFlightFallbackLinks(origin, destination, date);

  if (!hasRapidApiKey()) {
    return res.json({ source: "fallback", liveUnavailable: true, results: [], fallbackLinks: fallback });
  }

  const quota = await getQuotaStatus();
  if (quota.used >= quota.limit) {
    console.warn(`Sky Scrapper monthly quota reached (${quota.used}/${quota.limit}) - serving fallback links.`);
    return res.json({ source: "fallback", liveUnavailable: true, results: [], fallbackLinks: fallback });
  }

  try {
    // resolveAirport checks a permanent cache first - city/airport codes
    // never change, so after the first time anyone searches "Mumbai" this
    // never calls Sky Scrapper again for it. Cuts real API usage from 3
    // calls per search down to 1 (just searchFlightsRaw) for repeat cities.
    const originPlace = await resolveAirport(origin);
    const destPlace = await resolveAirport(destination);

    if (!originPlace || !destPlace) {
      throw new Error("Could not resolve origin/destination airports");
    }

    const originParams = originPlace;
    const destParams = destPlace;

    fallback = buildFlightFallbackLinks(originParams.skyId, destParams.skyId, date);

    const flightData = await searchFlightsRaw({
      originSkyId: originParams.skyId,
      destinationSkyId: destParams.skyId,
      originEntityId: originParams.entityId,
      destinationEntityId: destParams.entityId,
      date,
      adults,
    });

    const rawItineraries = flightData?.data?.itineraries || [];
    if (!Array.isArray(rawItineraries) || rawItineraries.length === 0) {
      console.warn("Sky Scrapper flight response had no usable itineraries - FULL raw:", JSON.stringify(flightData));
    }

    const results = (Array.isArray(rawItineraries) ? rawItineraries : [])
      .map((it: any) => {
        const leg = it.legs?.[0];
        return {
          price: it.price?.raw ?? it.price?.amount ?? null,
          currency: "INR",
          airline: leg?.carriers?.marketing?.[0]?.name || "Unknown Airline",
          from: leg?.origin?.name || origin,
          to: leg?.destination?.name || destination,
          durationMinutes: leg?.durationInMinutes ?? null,
          stops: leg?.stopCount ?? null,
          departure: leg?.departure || null,
          arrival: leg?.arrival || null,
          deeplink: it.deeplink || it.bookingLink || buildFlightDeeplink(originParams.skyId, destParams.skyId, date),
        };
      })
      .filter((f) => f.price != null)
      .sort((a, b) => a.price - b.price)
      .slice(0, 20);

    await PriceCache.create({
      searchKey: cacheKey,
      type: "flight",
      results,
      expiresAt: new Date(Date.now() + FLIGHT_CACHE_TTL_HOURS * 60 * 60 * 1000),
    });

    res.json({ source: "live", liveUnavailable: results.length === 0, results, fallbackLinks: fallback });
  } catch (err) {
    console.error("Flight search failed, serving fallback links:", err);
    res.json({ source: "fallback", liveUnavailable: true, results: [], fallbackLinks: fallback });
  }
}

export async function quotaStatus(_req: AuthedRequest, res: Response) {
  const status = await getQuotaStatus();
  res.json(status);
}