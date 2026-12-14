import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { MapPin, Plus, Sprout } from "lucide-react";
import { useMemo } from "react";

import { ForecastList } from "@/components/dashboard/ForecastList";
import { MoistureCard } from "@/components/dashboard/MoistureCard";
import { RecommendationCard } from "@/components/dashboard/RecommendationCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  cropValues,
  farmsQuery,
  isIrrigationMethod,
  soilValues,
  type FarmWithDetails,
} from "@/lib/farms";
import { useI18n } from "@/lib/i18n";
import { daysBetween, recommend } from "@/lib/irrigation";
import { fetchFarmWeather } from "@/lib/weather";

export const Route = createFileRoute("/_authenticated/dashboard")({
  validateSearch: (s: Record<string, unknown>): { farm?: string } => {
    const farm = s["farm"];
    return typeof farm === "string" && farm ? { farm } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(farmsQuery),
  head: () => ({
    meta: [
      { title: "My farm — Smart Irrigation Advisor" },
      {
        name: "description",
        content: "Today's watering advice, soil moisture and 7-day weather for your farm.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "My farm — Smart Irrigation Advisor" },
      { property: "og:description", content: "Today's watering advice for your farm." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
  errorComponent: DashboardError,
  notFoundComponent: () => <DashboardMessage />,
});

function DashboardMessage({ onRetry }: { onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <main className="mx-auto max-w-xl px-4 py-10 text-center">
      <p className="text-lg">{t("saveError")}</p>
      {onRetry && (
        <Button size="xl" className="mt-6" onClick={onRetry}>
          {t("retry")}
        </Button>
      )}
    </main>
  );
}

function DashboardError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <DashboardMessage
      onRetry={() => {
        void router.invalidate();
        reset();
      }}
    />
  );
}

function Dashboard() {
  const { t } = useI18n();
  const search = Route.useSearch();
  const { data: farms } = useSuspenseQuery(farmsQuery);
  const farm = farms.find((f) => f.id === search.farm) ?? farms[0];

  if (!farm) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12 text-center">
        <span className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-leaf-soft text-primary">
          <Sprout className="size-10" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-3xl font-extrabold">{t("noFarmTitle")}</h1>
        <p className="mt-2 text-lg text-muted-foreground">{t("noFarmBody")}</p>
        <Button asChild size="xl" className="mt-8 w-full sm:w-auto">
          <Link to="/farms/new">
            <Plus />
            {t("addFarm")}
          </Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      {farms.length > 1 && (
        <nav aria-label={t("farm")} className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {farms.map((f) => (
            <Link
              key={f.id}
              to="/dashboard"
              search={{ farm: f.id }}
              className={
                f.id === farm.id
                  ? "shrink-0 rounded-full bg-primary px-4 py-2.5 text-base font-semibold text-primary-foreground"
                  : "shrink-0 rounded-full border border-border bg-card px-4 py-2.5 text-base font-semibold"
              }
            >
              {f.name}
            </Link>
          ))}
        </nav>
      )}
      <FarmAdvice farm={farm} />
    </main>
  );
}

function FarmAdvice({ farm }: { farm: FarmWithDetails }) {
  const { t, tName, formatNumber } = useI18n();
  const weather = useQuery({
    queryKey: ["weather", farm.latitude, farm.longitude],
    queryFn: () => fetchFarmWeather(farm.latitude, farm.longitude),
    staleTime: 30 * 60 * 1000,
  });

  const rec = useMemo(() => {
    if (!weather.data || !isIrrigationMethod(farm.irrigation_method)) return null;
    return recommend({
      crop: cropValues(farm.crops),
      soil: soilValues(farm.soil_types),
      areaAcres: farm.area_acres,
      method: farm.irrigation_method,
      sowingDate: farm.sowing_date,
      past: weather.data.past,
      forecast: weather.data.forecast,
    });
  }, [weather.data, farm]);

  const today = weather.data?.forecast[0]?.date;
  const cropDay = today ? daysBetween(farm.sowing_date, today) : null;

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-3xl font-extrabold">{farm.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-base text-muted-foreground">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{farm.location_name}</span>
          </p>
          <p className="mt-1 text-base text-muted-foreground">
            {tName(`crop_${farm.crops.slug}`, farm.crops.name)}
            {" · "}
            {t("acres", { area: formatNumber(farm.area_acres, 2) })}
            {cropDay !== null && (
              <>
                {" · "}
                {cropDay >= 0 ? t("daySinceSowing", { day: cropDay }) : t("notSownYet")}
              </>
            )}
          </p>
        </div>
        <Button asChild variant="outline" className="h-12 shrink-0 rounded-full px-4 text-base">
          <Link to="/farms/new">
            <Plus />
            <span className="hidden sm:inline">{t("addFarm")}</span>
            <span className="sr-only sm:hidden">{t("addFarm")}</span>
          </Link>
        </Button>
      </div>

      {weather.isPending ? (
        <div className="mt-6 space-y-4" role="status">
          <span className="sr-only">{t("loadingAdvice")}</span>
          <Skeleton className="h-64 rounded-3xl" />
          <Skeleton className="h-48 rounded-3xl" />
        </div>
      ) : weather.isError || !rec ? (
        // Without real weather there is no advice to give; never fall back to a guess.
        <div role="alert" className="mt-6 rounded-3xl border border-border bg-card p-6 text-center">
          <p className="text-lg">{t("weatherError")}</p>
          <Button size="xl" className="mt-4" onClick={() => void weather.refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-[3fr_2fr] lg:items-start">
          <div className="space-y-4">
            <RecommendationCard rec={rec} />
            <MoistureCard rec={rec} />
          </div>
          <ForecastList forecast={weather.data.forecast} />
        </div>
      )}
    </>
  );
}
