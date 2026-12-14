import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

import type { CropValues, IrrigationMethod, SoilValues } from "./irrigation";

// Farm data is read in the browser as the signed-in farmer; row-level security keeps it to their own farms.
export const farmsQuery = queryOptions({
  queryKey: ["farms"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("farms")
      .select("*, crops(*), soil_types(*)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const cropsQuery = queryOptions({
  queryKey: ["crops"],
  queryFn: async () => {
    const { data, error } = await supabase.from("crops").select("id, slug, name").order("name");
    if (error) throw error;
    return data;
  },
});

export const soilTypesQuery = queryOptions({
  queryKey: ["soil_types"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("soil_types")
      .select("id, slug, name")
      .order("field_capacity");
    if (error) throw error;
    return data;
  },
});

export type FarmWithDetails = Awaited<ReturnType<NonNullable<typeof farmsQuery.queryFn>>>[number];

export function cropValues(crop: FarmWithDetails["crops"]): CropValues {
  return {
    kcIni: crop.kc_ini,
    kcMid: crop.kc_mid,
    kcEnd: crop.kc_end,
    rootDepthM: crop.root_depth_m,
    p: crop.depletion_fraction,
    stageIniDays: crop.stage_ini_days,
    stageDevDays: crop.stage_dev_days,
    stageMidDays: crop.stage_mid_days,
    stageLateDays: crop.stage_late_days,
  };
}

export function soilValues(soil: FarmWithDetails["soil_types"]): SoilValues {
  return { fieldCapacity: soil.field_capacity, wiltingPoint: soil.wilting_point };
}

export const IRRIGATION_METHODS: IrrigationMethod[] = ["drip", "sprinkler", "flood"];

export function isIrrigationMethod(value: string): value is IrrigationMethod {
  return (IRRIGATION_METHODS as string[]).includes(value);
}
