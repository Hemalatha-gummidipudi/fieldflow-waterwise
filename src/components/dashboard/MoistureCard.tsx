import { Info } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import type { Recommendation } from "@/lib/irrigation";

export function MoistureCard({ rec }: { rec: Recommendation }) {
  const { t, formatNumber } = useI18n();
  const pct = Math.round(Math.min(1, Math.max(0, rec.availableFraction)) * 100);

  return (
    <section className="rounded-3xl border border-border bg-card p-6">
      <h2 className="text-xl font-bold">{t("soilMoisture")}</h2>
      <p className="mt-2 font-display text-5xl font-extrabold text-water">
        {formatNumber(rec.moisture * 100)}%
      </p>
      <div
        className="mt-4 h-4 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={t("usableWaterLeft", { pct })}
      >
        <div className="h-full rounded-full bg-water" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-base">{t("usableWaterLeft", { pct })}</p>
      {rec.source === "weather" && (
        <p className="mt-4 flex gap-2 rounded-xl bg-muted p-3 text-sm text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{t("estimatedNote")}</span>
        </p>
      )}
    </section>
  );
}
