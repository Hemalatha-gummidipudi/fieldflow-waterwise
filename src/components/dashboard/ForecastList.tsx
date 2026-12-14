import { Cloud, CloudRain, Sun } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import type { FarmWeather } from "@/lib/weather";

export function ForecastList({ forecast }: { forecast: FarmWeather["forecast"] }) {
  const { t, locale, formatNumber } = useI18n();
  const dayName = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  return (
    <section className="rounded-3xl border border-border bg-card p-6">
      <h2 className="text-xl font-bold">{t("forecast7")}</h2>
      <ul className="mt-3 divide-y divide-border">
        {forecast.map((day, i) => {
          const rainy = day.rain >= 1;
          const Icon = rainy ? CloudRain : (day.weatherCode ?? 0) <= 1 ? Sun : Cloud;
          return (
            <li
              key={day.date}
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-3"
            >
              <span className="min-w-0 truncate text-base font-semibold">
                {i === 0 ? t("today") : dayName.format(new Date(`${day.date}T00:00:00Z`))}
              </span>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <Icon
                  className={rainy ? "size-6 text-water" : "size-6 text-earth"}
                  aria-hidden="true"
                />
                <span className="w-24">
                  {rainy ? (
                    <span className="font-semibold text-water">{formatNumber(day.rain, 1)} mm</span>
                  ) : (
                    "0 mm"
                  )}
                  {day.rainProbability !== null && (
                    <span className="block text-xs">
                      {t("rainChance", { pct: day.rainProbability })}
                    </span>
                  )}
                </span>
              </span>
              <span className="w-20 text-right text-base font-semibold tabular-nums">
                {day.tMax === null ? "–" : `${formatNumber(day.tMax)}°`}
                <span className="font-normal text-muted-foreground">
                  {" / "}
                  {day.tMin === null ? "–" : `${formatNumber(day.tMin)}°`}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
