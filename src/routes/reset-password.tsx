import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — Smart Irrigation Advisor" },
      {
        name: "description",
        content: "Choose a new password for your Smart Irrigation Advisor account.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Set a new password — Smart Irrigation Advisor" },
      { property: "og:description", content: "Choose a new password for your account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { t } = useI18n();
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      setError(t("authError"));
      return;
    }
    toast.success(t("passwordSaved"));
    void navigate({ to: "/dashboard", replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
        <h1 className="text-3xl font-extrabold">{t("resetTitle")}</h1>
        {!ready ? (
          <p className="mt-6 text-lg text-muted-foreground">{t("pleaseWait")}</p>
        ) : !user ? (
          // The emailed link signs the farmer in; without it there is nobody to set a password for.
          <div className="mt-6 space-y-4">
            <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-base text-destructive">
              {t("authError")}
            </p>
            <Button asChild size="xl" variant="outline" className="w-full">
              <Link to="/auth">{t("backToSignIn")}</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password" className="text-base">
                {t("newPassword")}
              </Label>
              <Input
                id="new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
                minLength={6}
                className="h-14 rounded-xl bg-card text-lg md:text-lg"
              />
              <p className="text-sm text-muted-foreground">{t("passwordHint")}</p>
            </div>
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-destructive/10 p-3 text-base text-destructive"
              >
                {error}
              </p>
            )}
            <Button type="submit" size="xl" className="w-full" disabled={busy}>
              {busy ? t("pleaseWait") : t("savePassword")}
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
