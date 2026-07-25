const XOTELO_BASE = "https://data.xotelo.com/api";

// Xotelo moved the /search endpoint behind RapidAPI. /list and /rates are
// still free on the direct endpoint. Get these two values from your
// RapidAPI dashboard -> Xotelo Hotel Prices -> "Code Snippets" tab.
const RAPIDAPI_KEY = process.env.XOTELO_RAPIDAPI_KEY ?? "";
const RAPIDAPI_HOST = process.env.XOTELO_RAPIDAPI_HOST ?? "xotelo-hotel-prices.p.rapidapi.com";
const RAPIDAPI_BASE = `https://${RAPIDAPI_HOST}`;

async function parseAndCheck(res: Response, path: string, params: Record<string, string | number>): Promise<any> {
  if (!res.ok) {
    throw new Error(`Xotelo API error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();

  if (data?.error) {
    console.error(`Xotelo API returned an error for ${path}`, {
      params,
      error: data.error,
    });
    const message =
      typeof data.error === "string"
        ? data.error
        : data.error?.message ?? JSON.stringify(data.error, null, 2);
    throw new Error(`Xotelo API returned error: ${message}`);
  }

  return data;
}

// Direct free endpoint - used for /list and /rates.
async function xoteloFetch(path: string, params: Record<string, string | number>): Promise<any> {
  const query = new URLSearchParams(params as Record<string, string>).toString();
  const res = await fetch(`${XOTELO_BASE}${path}?${query}`);
  return parseAndCheck(res, path, params);
}

// RapidAPI-gated endpoint - currently only /search requires this.
async function xoteloFetchViaRapidAPI(path: string, params: Record<string, string | number>): Promise<any> {
  if (!RAPIDAPI_KEY) {
    throw new Error(
      "Missing XOTELO_RAPIDAPI_KEY env var. Subscribe to the Xotelo API on RapidAPI and set XOTELO_RAPIDAPI_KEY / XOTELO_RAPIDAPI_HOST."
    );
  }

  const query = new URLSearchParams(params as Record<string, string>).toString();
  const res = await fetch(`${RAPIDAPI_BASE}${path}?${query}`, {
    headers: {
      "X-RapidAPI-Key": RAPIDAPI_KEY,
      "X-RapidAPI-Host": RAPIDAPI_HOST,
    },
  });
  return parseAndCheck(res, path, params);
}

// Searches by free-text query (e.g. "Goa"). Returns a mix of location and
// hotel entries - a location's "key" looks like "g297643", a specific
// hotel's "key" looks like "g297643-d1234567" (has a "-d" segment).
export async function xoteloSearch(query: string): Promise<any> {
  return xoteloFetchViaRapidAPI("/api/search", { query });
}

// Lists actual bookable hotels under a resolved location key.
export async function xoteloList(locationKey: string, limit = 15): Promise<any> {
  return xoteloFetch("/list", { location_key: locationKey, limit });
}

// Real-time OTA rates for one specific hotel key. Currency defaults to INR
// since that's what this app displays prices in - Xotelo supports USD, GBP,
// EUR, CAD, CHF, AUD, JPY, CNY, INR, THB, BRL, HKD, RUB, BZD.
export async function xoteloRates(hotelKey: string, checkin: string, checkout: string, currency = "INR"): Promise<any> {
  return xoteloFetch("/rates", { hotel_key: hotelKey, chk_in: checkin, chk_out: checkout, currency });
}