// FAO-56 water balance. Pure functions only: no network, no dates from the clock.

export type CropValues = {
  kcIni: number;
  kcMid: number;
  kcEnd: number;
  rootDepthM: number;
  /** Depletion fraction p: share of TAW the crop can use before stress. */
  p: number;
  stageIniDays: number;
  stageDevDays: number;
  stageMidDays: number;
  stageLateDays: number;
};

export type SoilValues = { fieldCapacity: number; wiltingPoint: number };

export type IrrigationMethod = "drip" | "sprinkler" | "flood";

export const EFFICIENCY: Record<IrrigationMethod, number> = {
  drip: 0.9,
  sprinkler: 0.75,
  flood: 0.6,
};

export const M2_PER_ACRE = 4047;

/** Days of forecast (today included) checked for rain before saying "Wait". */
export const RAIN_LOOKAHEAD_DAYS = 3;
/** Forecast rain counts only when its chance is at least this. */
export const MIN_RAIN_PROBABILITY = 50;

export type DayWeather = {
  date: string; // YYYY-MM-DD
  et0: number; // mm
  rain: number; // mm
  rainProbability: number | null; // %
  tMax: number | null;
  tMin: number | null;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function daysBetween(fromIso: string, toIso: string): number {
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** Crop coefficient for a day counted from sowing (day 0 = sowing day). */
export function kcForDay(crop: CropValues, daysSinceSowing: number): number {
  const d = Math.max(0, daysSinceSowing);
  const devStart = crop.stageIniDays;
  const midStart = devStart + crop.stageDevDays;
  const lateStart = midStart + crop.stageMidDays;
  const end = lateStart + crop.stageLateDays;
  if (d <= devStart) return crop.kcIni;
  if (d < midStart) {
    return crop.kcIni + ((crop.kcMid - crop.kcIni) * (d - devStart)) / crop.stageDevDays;
  }
  if (d <= lateStart) return crop.kcMid;
  if (d < end) {
    return crop.kcMid + ((crop.kcEnd - crop.kcMid) * (d - lateStart)) / crop.stageLateDays;
  }
  return crop.kcEnd;
}

/** Total available water in the root zone, mm. */
export function totalAvailableWater(soil: SoilValues, crop: CropValues): number {
  return (soil.fieldCapacity - soil.wiltingPoint) * crop.rootDepthM * 1000;
}

/** Readily available water, mm. */
export function readilyAvailableWater(soil: SoilValues, crop: CropValues): number {
  return crop.p * totalAvailableWater(soil, crop);
}

export function stepDepletion(
  previous: number,
  etc: number,
  rain: number,
  irrigation: number,
  taw: number,
): number {
  return clamp(previous + etc - rain - irrigation, 0, taw);
}

/** Depletion from a volumetric moisture reading (m3/m3). */
export function depletionFromSensor(soil: SoilValues, crop: CropValues, moisture: number): number {
  const taw = totalAvailableWater(soil, crop);
  return clamp((soil.fieldCapacity - moisture) * crop.rootDepthM * 1000, 0, taw);
}

export function litresNeeded(
  depletionMm: number,
  areaAcres: number,
  method: IrrigationMethod,
): number {
  return (depletionMm * areaAcres * M2_PER_ACRE) / EFFICIENCY[method];
}

export type RecommendationStatus = "water_today" | "wait_rain" | "water_in_days" | "wait";

export type Recommendation = {
  status: RecommendationStatus;
  /** Set for water_in_days. */
  daysUntil: number | null;
  /** Litres to apply: now for water_today, on the day for water_in_days, else 0. */
  litres: number;
  depletionMm: number;
  tawMm: number;
  rawMm: number;
  /** Volumetric soil moisture now, m3/m3. */
  moisture: number;
  /** Share of total available water left, 0..1. */
  availableFraction: number;
  /** Rain counted in the look-ahead window, mm. */
  rainAheadMm: number;
  source: "sensor" | "weather";
};

export type RecommendInput = {
  crop: CropValues;
  soil: SoilValues;
  areaAcres: number;
  method: IrrigationMethod;
  sowingDate: string;
  /** Days before today, oldest first. */
  past: DayWeather[];
  /** Today first. */
  forecast: DayWeather[];
  /** Latest sensor reading, m3/m3, when one exists. */
  sensorMoisture?: number;
};

const countedRain = (day: DayWeather) =>
  day.rainProbability === null || day.rainProbability >= MIN_RAIN_PROBABILITY ? day.rain : 0;

export function recommend(input: RecommendInput): Recommendation {
  const { crop, soil, areaAcres, method, sowingDate, past, forecast } = input;
  const taw = totalAvailableWater(soil, crop);
  const raw = readilyAvailableWater(soil, crop);
  const etc = (day: DayWeather) => kcForDay(crop, daysBetween(sowingDate, day.date)) * day.et0;

  let depletion = 0;
  let source: Recommendation["source"] = "weather";
  if (input.sensorMoisture !== undefined) {
    depletion = depletionFromSensor(soil, crop, input.sensorMoisture);
    source = "sensor";
  } else {
    for (const day of past) {
      depletion = stepDepletion(depletion, etc(day), day.rain, 0, taw);
    }
  }

  const window = forecast.slice(0, RAIN_LOOKAHEAD_DAYS);
  const rainAheadMm = window.reduce((sum, d) => sum + countedRain(d), 0);
  const etcAhead = window.reduce((sum, d) => sum + etc(d), 0);

  const base = {
    depletionMm: depletion,
    tawMm: taw,
    rawMm: raw,
    moisture: soil.fieldCapacity - depletion / (crop.rootDepthM * 1000),
    availableFraction: taw > 0 ? 1 - depletion / taw : 0,
    rainAheadMm,
    source,
  };

  if (depletion >= raw) {
    if (rainAheadMm > 0 && depletion + etcAhead - rainAheadMm < raw) {
      return { ...base, status: "wait_rain", daysUntil: null, litres: 0 };
    }
    return {
      ...base,
      status: "water_today",
      daysUntil: null,
      litres: litresNeeded(depletion, areaAcres, method),
    };
  }

  let projected = depletion;
  for (const [i, day] of forecast.entries()) {
    projected = stepDepletion(projected, etc(day), countedRain(day), 0, taw);
    if (projected >= raw) {
      return {
        ...base,
        status: "water_in_days",
        daysUntil: i + 1,
        litres: litresNeeded(projected, areaAcres, method),
      };
    }
  }
  return { ...base, status: "wait", daysUntil: null, litres: 0 };
}
