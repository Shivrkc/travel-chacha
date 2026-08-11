import { DatasetService } from "./DatasetService.js";
import type { Weather, MonthlyWeather } from "./DatasetTypes.js";

export const WeatherService = {
  getWeather(destinationId: string): Weather | null {
    return (
      DatasetService.weather.find((w) => w.destination_id === destinationId) ??
      null
    );
  },

  getMonthlyWeather(destinationId: string, month: string): MonthlyWeather | null {
    const weather = this.getWeather(destinationId);
    if (!weather?.monthly_weather) return null;
    const lower = month.toLowerCase();
    return (
      weather.monthly_weather.find((m) =>
        m.month?.toLowerCase().startsWith(lower)
      ) ?? null
    );
  },

  getBestMonths(destinationId: string): MonthlyWeather[] {
    const weather = this.getWeather(destinationId);
    if (!weather?.monthly_weather) return [];
    return weather.monthly_weather.filter(
      (m) =>
        m.condition?.toLowerCase().includes("pleasant") ||
        m.condition?.toLowerCase().includes("sunny") ||
        m.condition?.toLowerCase().includes("clear")
    );
  },
};
