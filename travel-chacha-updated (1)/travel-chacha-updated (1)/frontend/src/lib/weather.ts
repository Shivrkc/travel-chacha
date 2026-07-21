// Live location + weather helpers.
// Uses Open-Meteo (https://open-meteo.com) for weather - free, no API key, CORS-enabled.
// Uses BigDataCloud's free reverse-geocode-client endpoint for turning coordinates
// into a city/country name - also free, no API key, CORS-enabled, made for client-side use.

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface LiveWeather {
  tempC: number;
  condition: string;
  humidity: number;
  windKph: number;
}

export interface LiveLocationInfo {
  city: string;
  country: string;
}

// Maps Open-Meteo's WMO weather codes to short, human-readable descriptions.
// Reference: https://open-meteo.com/en/docs (WMO Weather interpretation codes)
const WEATHER_CODE_MAP: Record<number, string> = {
  0: "Clear sky",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Dense drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Light rain showers",
  81: "Rain showers",
  82: "Violent rain showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Severe thunderstorm with hail",
};

export function describeWeatherCode(code: number): string {
  return WEATHER_CODE_MAP[code] || "Unknown conditions";
}

// Wraps the browser's geolocation API in a promise. Rejects cleanly (no throw)
// with a plain error message if the user denies permission or it's unsupported,
// so callers can show a graceful fallback instead of crashing.
export function getBrowserLocation(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation is not supported by this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(new Error(err.message || "Location permission denied.")),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 }
    );
  });
}

export async function reverseGeocode({ lat, lng }: Coordinates): Promise<LiveLocationInfo> {
  const res = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
  );
  if (!res.ok) throw new Error("Reverse geocoding failed");
  const data = await res.json();
  return {
    city: data.city || data.locality || data.principalSubdivision || "Unknown location",
    country: data.countryName || "",
  };
}

export async function fetchLiveWeather({ lat, lng }: Coordinates): Promise<LiveWeather> {
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`
  );
  if (!res.ok) throw new Error("Weather lookup failed");
  const data = await res.json();
  const current = data.current;
  return {
    tempC: Math.round(current.temperature_2m),
    condition: describeWeatherCode(current.weather_code),
    humidity: Math.round(current.relative_humidity_2m),
    windKph: Math.round(current.wind_speed_10m),
  };
}
