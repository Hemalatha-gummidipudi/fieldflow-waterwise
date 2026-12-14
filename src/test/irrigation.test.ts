import { describe, expect, it } from "vitest";

import {
  depletionFromSensor,
  kcForDay,
  litresNeeded,
  readilyAvailableWater,
  recommend,
  stepDepletion,
  totalAvailableWater,
  type CropValues,
  type DayWeather,
} from "@/lib/irrigation";

const tomato: CropValues = {
  kcIni: 0.6,
  kcMid: 1.15,
  kcEnd: 0.8,
  rootDepthM: 0.7,
  p: 0.4,
  stageIniDays: 30,
  stageDevDays: 40,
  stageMidDays: 45,
  stageLateDays: 30,
};
const loam = { fieldCapacity: 0.25, wiltingPoint: 0.12 };

const day = (
  date: string,
  et0: number,
  rain = 0,
  rainProbability: number | null = 0,
): DayWeather => ({
  date,
  et0,
  rain,
  rainProbability,
  tMax: 32,
  tMin: 22,
});

describe("FAO-56 water balance", () => {
  it("TAW = (field capacity - wilting point) x root depth x 1000", () => {
    expect(totalAvailableWater(loam, tomato)).toBeCloseTo(91);
  });

  it("RAW = p x TAW", () => {
    expect(readilyAvailableWater(loam, tomato)).toBeCloseTo(36.4);
  });

  it("Kc follows days since sowing through the growth stages", () => {
    expect(kcForDay(tomato, 10)).toBeCloseTo(0.6);
    expect(kcForDay(tomato, 50)).toBeCloseTo(0.875);
    expect(kcForDay(tomato, 80)).toBeCloseTo(1.15);
    expect(kcForDay(tomato, 130)).toBeCloseTo(0.975);
    expect(kcForDay(tomato, 200)).toBeCloseTo(0.8);
  });

  it("daily depletion = previous + ETc - rain - irrigation, limited to 0..TAW", () => {
    expect(stepDepletion(10, 5, 2, 3, 91)).toBe(10);
    expect(stepDepletion(5, 3, 20, 0, 91)).toBe(0);
    expect(stepDepletion(90, 5, 0, 0, 91)).toBe(91);
  });

  it("a sensor reading sets depletion = (field capacity - moisture) x root depth x 1000", () => {
    expect(depletionFromSensor(loam, tomato, 0.2)).toBeCloseTo(35);
    expect(depletionFromSensor(loam, tomato, 0.3)).toBe(0);
    expect(depletionFromSensor(loam, tomato, 0.01)).toBeCloseTo(91);
  });

  it("litres = depletion x area (1 acre = 4047 m2) / efficiency", () => {
    expect(litresNeeded(30, 1, "drip")).toBeCloseTo((30 * 4047) / 0.9);
    expect(litresNeeded(30, 2, "sprinkler")).toBeCloseTo((30 * 8094) / 0.75);
    expect(litresNeeded(30, 1, "flood")).toBeCloseTo((30 * 4047) / 0.6);
  });
});

describe("recommendation", () => {
  const common = {
    crop: tomato,
    soil: loam,
    areaAcres: 1,
    method: "drip" as const,
    sowingDate: "2026-01-01",
  };
  // Mid-season (Kc 1.15) from day 70: 2026-03-12 onwards.
  const dryPast = Array.from({ length: 8 }, (_, i) => day(`2026-03-${12 + i}`, 5));
  const dryAhead = Array.from({ length: 7 }, (_, i) => day(`2026-03-${20 + i}`, 5));

  it("says water today when depletion reaches RAW, with the litres to apply", () => {
    const r = recommend({ ...common, past: dryPast, forecast: dryAhead });
    expect(r.depletionMm).toBeCloseTo(46);
    expect(r.status).toBe("water_today");
    expect(r.litres).toBeCloseTo((46 * 4047) / 0.9);
  });

  it("says wait when enough rain is forecast within 2 days", () => {
    const forecast = [dryAhead[0]!, day("2026-03-21", 5, 40, 80), ...dryAhead.slice(2)];
    const r = recommend({ ...common, past: dryPast, forecast });
    expect(r.status).toBe("wait_rain");
    expect(r.litres).toBe(0);
  });

  it("does not wait for unlikely or too little rain", () => {
    const unlikely = [dryAhead[0]!, day("2026-03-21", 5, 40, 20), ...dryAhead.slice(2)];
    expect(recommend({ ...common, past: dryPast, forecast: unlikely }).status).toBe("water_today");
    const little = [dryAhead[0]!, day("2026-03-21", 5, 3, 90), ...dryAhead.slice(2)];
    expect(recommend({ ...common, past: dryPast, forecast: little }).status).toBe("water_today");
  });

  it("says water in X days while depletion is still below RAW", () => {
    const r = recommend({ ...common, past: dryPast.slice(0, 4), forecast: dryAhead });
    // 23 mm now, +5.75 mm a day: passes 36.4 mm after 3 days.
    expect(r.status).toBe("water_in_days");
    expect(r.daysUntil).toBe(3);
  });

  it("uses the sensor reading instead of the weather balance when one exists", () => {
    const r = recommend({ ...common, past: dryPast, forecast: dryAhead, sensorMoisture: 0.24 });
    expect(r.source).toBe("sensor");
    expect(r.depletionMm).toBeCloseTo(7);
    expect(r.status).toBe("water_in_days");
  });
});
