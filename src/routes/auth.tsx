import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { GoogleButton } from "@/components/GoogleButton";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

type Mode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup" } =>
    s["mode"] === "signup" ? { mode: "signup" } : {},
  head: () => ({
    meta: [
      { title: "Sign in — Smart Irrigation Advisor" },
      {
        name: "description",
        content: "Sign in or create an account to get watering advice for your farm.",
      },
      { property: "og:title", content: "Sign in — Smart Irrigation Advisor" },
      {
        property: "og:description",
        content: "Sign in or create an account to get watering advice for your farm.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { t, language } = useI18n();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>(search.mode ?? "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (user) void navigate({ to: "/dashboard", replace: true });
  }, [user, navigate]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      } else if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: name.trim(), language },
          },
        });
        if (err) throw err;
        // With email confirmation on there is no session until the link is opened.
        if (!data.session) setNotice(t("checkEmail"));
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (err) throw err;
        setNotice(t("resetSent"));
      }
    } catch {
      setError(t("authError"));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    setError(null);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) setError(t("authError"));
    setBusy(false);
  };

  const title =
    mode === "signin"
      ? t("welcomeBack")
      : mode === "signup"
        ? t("createYourAccount")
        : t("resetTitle");
  const submitLabel =
    mode === "signin" ? t("signIn") : mode === "signup" ? t("createAccount") : t("sendResetLink");

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
        <h1 className="text-3xl font-extrabold">{title}</h1>

        {mode !== "forgot" && (
          <div role="tablist" className="mt-6 grid grid-cols-2 rounded-2xl bg-muted p-1">
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={
                  mode === m
                    ? "h-12 cursor-pointer rounded-xl bg-card text-base font-semibold shadow-xs"
                    : "h-12 cursor-pointer rounded-xl text-base font-semibold text-muted-foreground"
                }
              >
                {m === "signin" ? t("signIn") : t("signUp")}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <div className="space-y-2">
              <Label htmlFor="name" className="text-base">
                {t("yourName")}
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
                maxLength={80}
                className="h-14 rounded-xl bg-card text-lg md:text-lg"
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email" className="text-base">
              {t("email")}
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              className="h-14 rounded-xl bg-card text-lg md:text-lg"
            />
          </div>
          {mode !== "forgot" && (
            <div className="space-y-2">
              <Label htmlFor="password" className="text-base">
                {t("password")}
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={6}
                className="h-14 rounded-xl bg-card text-lg md:text-lg"
              />
              {mode === "signup" && (
                <p className="text-sm text-muted-foreground">{t("passwordHint")}</p>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-base text-destructive">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-xl bg-accent p-3 text-base text-accent-foreground">
              {notice}
            </p>
          )}

          <Button type="submit" size="xl" className="w-full" disabled={busy}>
            {busy ? t("pleaseWait") : submitLabel}
          </Button>

          {mode === "signin" && (
            <button
              type="button"
              onClick={() => switchMode("forgot")}
              className="block w-full cursor-pointer py-2 text-center text-base font-semibold text-primary underline-offset-4 hover:underline"
            >
              {t("forgotPassword")}
            </button>
          )}
          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="block w-full cursor-pointer py-2 text-center text-base font-semibold text-primary underline-offset-4 hover:underline"
            >
              {t("backToSignIn")}
            </button>
          )}
        </form>

        {mode !== "forgot" && (
          <>
            <div className="my-6 flex items-center gap-3 text-sm text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t("or")}
              <span className="h-px flex-1 bg-border" />
            </div>
            <GoogleButton label={t("continueWithGoogle")} onClick={google} disabled={busy} />
          </>
        )}
      </main>
    </div>
  );
}
