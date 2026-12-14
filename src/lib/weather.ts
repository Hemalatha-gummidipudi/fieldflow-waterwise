import type { DayWeather } from "./irrigation";

// Open-Meteo is free and needs no key, so the browser calls it directly.
export const PAST_DAYS = 30;
export const FORECAST_DAYS = 7;

export type FarmWeather = {
  /** Days before today, oldest first. */
  past: DayWeather[];
  /** Today first. */
  forecast: (DayWeather & { weatherCode: number | null })[];
};

type OpenMeteoDaily = {
  time: string[];
  temperature_2m_max: (number | null)[];
  temperature_2m_min: (number | null)[];
  precipitation_sum: (number | null)[];
  precipitation_probability_max: (number | null)[];
  et0_fao_evapotranspiration: (number | null)[];
  weather_code: (number | null)[];
};

export async function fetchFarmWeather(latitude: number, longitude: number): Promise<FarmWeather> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    daily:
      "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,weather_code",
    timezone: "auto",
    past_days: String(PAST_DAYS),
    forecast_days: String(FORECAST_DAYS),
  }).toString();
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Weather request failed: ${res.status}`);
  const body = (await res.json()) as { daily?: OpenMeteoDaily };
  const d = body.daily;
  if (!d || d.time.length < PAST_DAYS + 1) throw new Error("Weather response was incomplete");

  const days = d.time.map((date, i) => {
    const et0 = d.et0_fao_evapotranspiration[i];
    // A day without ET0 cannot be used in the balance; never invent one.
    if (et0 === null || et0 === undefined) throw new Error(`No ET0 for ${date}`);
    return {
      date,
      et0,
      rain: d.precipitation_sum[i] ?? 0,
      rainProbability: d.precipitation_probability_max[i] ?? null,
      tMax: d.temperature_2m_max[i] ?? null,
      tMin: d.temperature_2m_min[i] ?? null,
      weatherCode: d.weather_code[i] ?? null,
    };
  });
  return { past: days.slice(0, PAST_DAYS), forecast: days.slice(PAST_DAYS) };
}

export type Place = {
  id: number;
  name: string;
  region: string;
  latitude: number;
  longitude: number;
};

export async function searchPlaces(query: string, language: string): Promise<Place[]> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: query,
    count: "6",
    language,
    format: "json",
  }).toString();
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Place search failed: ${res.status}`);
  const body = (await res.json()) as {
    results?: {
      id: number;
      name: string;
      admin1?: string;
      admin2?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }[];
  };
  return (body.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    region: [r.admin2, r.admin1, r.country].filter(Boolean).join(", "),
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}
