import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";

import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export function SiteHeader() {
  const { user, ready } = useAuth();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
        <Link to={user ? "/dashboard" : "/"} className="flex min-w-0 items-center gap-2.5">
          <Logo className="size-10 shrink-0" />
          <span className="hidden truncate font-display text-xl font-bold sm:block">
            {t("appName")}
          </span>
        </Link>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
          {ready &&
            (user ? (
              <Button variant="outline" className="h-11 rounded-full px-4" onClick={signOut}>
                <LogOut />
                <span className="hidden sm:inline">{t("signOut")}</span>
                <span className="sr-only sm:hidden">{t("signOut")}</span>
              </Button>
            ) : (
              <Button asChild className="h-11 rounded-full px-5 text-base">
                <Link to="/auth">{t("signIn")}</Link>
              </Button>
            ))}
        </div>
      </div>
    </header>
  );
}
