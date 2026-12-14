import { CalendarClock, CloudRain, Droplets, Sprout } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import type { Recommendation } from "@/lib/irrigation";
import { cn } from "@/lib/utils";

/** Litres are rounded to the nearest 100 so the number is easy to read out. */
const roundLitres = (litres: number) => Math.round(litres / 100) * 100;

export function RecommendationCard({ rec }: { rec: Recommendation }) {
  const { t, formatNumber } = useI18n();

  const view = (() => {
    switch (rec.status) {
      case "water_today":
        return {
          Icon: Droplets,
          tone: "bg-water text-water-foreground",
          title: t("waterToday"),
          amount: t("litresNeeded", { litres: formatNumber(roundLitres(rec.litres)) }),
          reason: t("reasonDry", {
            depletion: formatNumber(rec.depletionMm),
            raw: formatNumber(rec.rawMm),
          }),
        };
      case "wait_rain":
        return {
          Icon: CloudRain,
          tone: "bg-earth text-earth-foreground",
          title: t("wait"),
          amount: t("noWaterNeeded"),
          reason: t("reasonRain", { rain: formatNumber(rec.rainAheadMm) }),
        };
      case "water_in_days":
        return {
          Icon: CalendarClock,
          tone: "bg-primary text-primary-foreground",
          title:
            rec.daysUntil === 1
              ? t("waterTomorrow")
              : t("waterInDays", { days: rec.daysUntil ?? 0 }),
          amount: t("litresOnDay", { litres: formatNumber(roundLitres(rec.litres)) }),
          reason: t("reasonSoon"),
        };
      case "wait":
        return {
          Icon: Sprout,
          tone: "bg-primary text-primary-foreground",
          title: t("wait"),
          amount: t("noWaterNeeded"),
          reason: t("reasonOk"),
        };
    }
  })();

  return (
    <section
      data-testid="recommendation-card"
      data-status={rec.status}
      className={cn("rounded-3xl p-6 shadow-soft sm:p-8", view.tone)}
    >
      <view.Icon className="size-12" aria-hidden="true" />
      <h2 className="mt-4 text-4xl leading-tight font-extrabold sm:text-5xl">{view.title}</h2>
      <p className="mt-2 text-2xl font-semibold">{view.amount}</p>
      <p className="mt-4 text-lg opacity-90">{view.reason}</p>
    </section>
  );
}
