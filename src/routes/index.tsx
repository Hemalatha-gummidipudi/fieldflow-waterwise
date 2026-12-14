import { createFileRoute, Link } from "@tanstack/react-router";
import { CloudSun, Droplets, MapPin } from "lucide-react";

import heroAsset from "@/assets/field-hero.jpg.asset.json";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/lib/i18n";

const DESCRIPTION =
  "Add your field and get one clear answer every day: water today, wait, or water in a few days, with the litres needed. In English, Hindi and Telugu.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Smart Irrigation Advisor — know when to water and how much" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Smart Irrigation Advisor" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useI18n();
  const { user } = useAuth();

  const steps = [
    { Icon: MapPin, title: t("step1Title"), body: t("step1Body") },
    { Icon: CloudSun, title: t("step2Title"), body: t("step2Body") },
    { Icon: Droplets, title: t("step3Title"), body: t("step3Body") },
  ];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="relative isolate overflow-hidden">
          <img
            src={heroAsset.url}
            alt=""
            fetchPriority="high"
            width={1792}
            height={1008}
            className="absolute inset-0 -z-20 size-full object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-t from-foreground/90 via-foreground/55 to-foreground/20" />
          <div className="mx-auto flex min-h-[78vh] max-w-5xl flex-col justify-end px-4 pt-24 pb-10 sm:pb-16">
            <h1 className="max-w-2xl text-4xl leading-tight font-extrabold text-primary-foreground sm:text-6xl">
              {t("tagline")}
            </h1>
            <p className="mt-4 max-w-xl text-lg text-primary-foreground/90 sm:text-xl">
              {t("heroBody")}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {user ? (
                <Button asChild size="xl" className="w-full sm:w-auto">
                  <Link to="/dashboard">{t("openMyFarm")}</Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="xl" className="w-full sm:w-auto">
                    <Link to="/auth" search={{ mode: "signup" }}>
                      {t("getStarted")}
                    </Link>
                  </Button>
                  <Button asChild size="xl" variant="secondary" className="w-full sm:w-auto">
                    <Link to="/auth">{t("signIn")}</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
          <h2 className="text-3xl font-extrabold">{t("howItWorks")}</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {steps.map(({ Icon, title, body }, i) => (
              <li key={title} className="rounded-3xl border border-border bg-card p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-leaf-soft text-primary">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <span className="font-display text-2xl font-extrabold text-earth">{i + 1}</span>
                </div>
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mt-1 text-base text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-sm text-muted-foreground">{t("landingNote")}</p>
        </section>
      </main>
    </div>
  );
}
