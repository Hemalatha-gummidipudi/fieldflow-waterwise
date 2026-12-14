import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Check, LocateFixed, MapPin, Search } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { cropsQuery, IRRIGATION_METHODS, soilTypesQuery } from "@/lib/farms";
import { useI18n } from "@/lib/i18n";
import type { IrrigationMethod } from "@/lib/irrigation";
import type { TranslationKey } from "@/lib/translations";
import { cn } from "@/lib/utils";
import { searchPlaces, type Place } from "@/lib/weather";

export const Route = createFileRoute("/_authenticated/farms/new")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(cropsQuery),
      context.queryClient.ensureQueryData(soilTypesQuery),
    ]),
  head: () => ({
    meta: [
      { title: "Add farm — Smart Irrigation Advisor" },
      { name: "description", content: "Add your field's location, soil, crop and sowing date." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Add farm — Smart Irrigation Advisor" },
      {
        property: "og:description",
        content: "Add your field's location, soil, crop and sowing date.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewFarmPage,
  errorComponent: NewFarmError,
  notFoundComponent: () => null,
});

function NewFarmError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <main className="mx-auto max-w-xl px-4 py-10 text-center">
      <p className="text-lg">{t("saveError")}</p>
      <Button
        size="xl"
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        {t("retry")}
      </Button>
    </main>
  );
}

function Choice({
  selected,
  onClick,
  children,
  hint,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "flex min-h-14 cursor-pointer flex-col items-start justify-center rounded-xl border-2 px-4 py-2 text-left text-lg font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
        selected
          ? "border-primary bg-accent text-accent-foreground"
          : "border-border bg-card hover:border-primary/50",
      )}
    >
      <span>{children}</span>
      {hint && <span className="text-sm font-normal text-muted-foreground">{hint}</span>}
    </button>
  );
}

type Location = { name: string; latitude: number; longitude: number };

function NewFarmPage() {
  const { t, tName, language } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: crops } = useSuspenseQuery(cropsQuery);
  const { data: soils } = useSuspenseQuery(soilTypesQuery);

  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [soilId, setSoilId] = useState("");
  const [cropId, setCropId] = useState("");
  const [sowingDate, setSowingDate] = useState("");
  const [method, setMethod] = useState<IrrigationMethod | "">("");
  const [location, setLocation] = useState<Location | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [placeQuery, setPlaceQuery] = useState("");
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [placeBusy, setPlaceBusy] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);

  const runSearch = async () => {
    const q = placeQuery.trim();
    if (q.length < 2) return;
    setPlaceBusy(true);
    setPlaceError(null);
    try {
      setPlaces(await searchPlaces(q, language));
    } catch {
      setPlaces(null);
      setPlaceError(t("searchError"));
    } finally {
      setPlaceBusy(false);
    }
  };

  const useMyLocation = () => {
    setPlaceError(null);
    if (!("geolocation" in navigator)) {
      setPlaceError(t("locationError"));
      return;
    }
    setPlaceBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPlaceBusy(false);
        setPlaces(null);
        setLocation({
          name: t("myLocation"),
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      () => {
        setPlaceBusy(false);
        setPlaceError(t("locationError"));
      },
      { timeout: 15_000 },
    );
  };

  const save = useMutation({
    mutationFn: async (input: {
      name: string;
      location: Location;
      area: number;
      method: IrrigationMethod;
    }) => {
      const { data, error } = await supabase
        .from("farms")
        .insert({
          name: input.name,
          location_name: input.location.name,
          latitude: input.location.latitude,
          longitude: input.location.longitude,
          area_acres: input.area,
          soil_type_id: soilId,
          crop_id: cropId,
          sowing_date: sowingDate,
          irrigation_method: input.method,
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: ["farms"] });
      toast.success(t("farmSaved"));
      void navigate({ to: "/dashboard", search: { farm: id } });
    },
    onError: () => setFormError(t("saveError")),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const areaNumber = Number(area);
    const trimmed = name.trim();
    if (
      !trimmed ||
      !location ||
      !soilId ||
      !cropId ||
      !sowingDate ||
      !method ||
      !Number.isFinite(areaNumber) ||
      areaNumber <= 0
    ) {
      setFormError(t("fillAll"));
      return;
    }
    setFormError(null);
    save.mutate({ name: trimmed, location, area: areaNumber, method });
  };

  const inputClass = "h-14 rounded-xl bg-card text-lg md:text-lg";

  return (
    <main className="mx-auto max-w-xl px-4 py-6 sm:py-8">
      <h1 className="text-3xl font-extrabold">{t("addFarmTitle")}</h1>
      <form onSubmit={submit} className="mt-6 space-y-7" noValidate>
        <div className="space-y-2">
          <Label htmlFor="farm-name" className="text-lg font-semibold">
            {t("farmName")}
          </Label>
          <Input
            id="farm-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("farmNamePlaceholder")}
            maxLength={60}
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="place-search" className="text-lg font-semibold">
            {t("location")}
          </Label>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input
              id="place-search"
              value={placeQuery}
              onChange={(e) => setPlaceQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void runSearch();
                }
              }}
              placeholder={t("searchVillage")}
              className={inputClass}
            />
            <Button type="button" size="xl" onClick={() => void runSearch()} disabled={placeBusy}>
              <Search />
              <span className="sr-only sm:not-sr-only">{t("search")}</span>
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xl"
            className="w-full"
            onClick={useMyLocation}
            disabled={placeBusy}
          >
            <LocateFixed />
            {t("useMyLocation")}
          </Button>
          {placeError && (
            <p role="alert" className="text-base text-destructive">
              {placeError}
            </p>
          )}
          {places && places.length === 0 && (
            <p className="text-base text-muted-foreground">{t("noPlaces")}</p>
          )}
          {places && places.length > 0 && (
            <ul className="space-y-2">
              {places.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setLocation({
                        name: p.region ? `${p.name}, ${p.region}` : p.name,
                        latitude: p.latitude,
                        longitude: p.longitude,
                      });
                      setPlaces(null);
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left hover:border-primary/50 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <MapPin className="size-5 shrink-0 text-earth" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate text-lg font-semibold">{p.name}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {p.region}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {location && (
            <p
              data-testid="selected-location"
              className="flex items-center gap-2 rounded-xl bg-accent p-3 text-base font-semibold text-accent-foreground"
            >
              <Check className="size-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">{location.name}</span>
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="area" className="text-lg font-semibold">
            {t("areaAcres")}
          </Label>
          <Input
            id="area"
            type="number"
            inputMode="decimal"
            min="0.05"
            step="0.05"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className={inputClass}
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-lg font-semibold">{t("soilType")}</legend>
          <div role="radiogroup" aria-label={t("soilType")} className="grid gap-2 sm:grid-cols-3">
            {soils.map((s) => (
              <Choice
                key={s.id}
                selected={soilId === s.id}
                onClick={() => setSoilId(s.id)}
                hint={tName(`soilHint_${s.slug}`, "")}
              >
                {tName(`soil_${s.slug}`, s.name)}
              </Choice>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-lg font-semibold">{t("crop")}</legend>
          <div
            role="radiogroup"
            aria-label={t("crop")}
            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            {crops.map((c) => (
              <Choice key={c.id} selected={cropId === c.id} onClick={() => setCropId(c.id)}>
                {tName(`crop_${c.slug}`, c.name)}
              </Choice>
            ))}
          </div>
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="sowing-date" className="text-lg font-semibold">
            {t("sowingDate")}
          </Label>
          <Input
            id="sowing-date"
            type="date"
            value={sowingDate}
            onChange={(e) => setSowingDate(e.target.value)}
            className={inputClass}
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-lg font-semibold">{t("irrigationMethod")}</legend>
          <div
            role="radiogroup"
            aria-label={t("irrigationMethod")}
            className="grid grid-cols-3 gap-2"
          >
            {IRRIGATION_METHODS.map((m) => (
              <Choice key={m} selected={method === m} onClick={() => setMethod(m)}>
                {t(`method_${m}` as TranslationKey)}
              </Choice>
            ))}
          </div>
        </fieldset>

        {formError && (
          <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-base text-destructive">
            {formError}
          </p>
        )}

        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <Button type="submit" size="xl" className="w-full" disabled={save.isPending}>
            {save.isPending ? t("pleaseWait") : t("saveFarm")}
          </Button>
          <Button asChild type="button" variant="ghost" size="xl">
            <Link to="/dashboard">{t("cancel")}</Link>
          </Button>
        </div>
      </form>
    </main>
  );
}
