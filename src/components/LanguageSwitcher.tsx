import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/lib/i18n";
import { LANGUAGES, type Language } from "@/lib/translations";
import { cn } from "@/lib/utils";

const SHORT: Record<Language, string> = { en: "EN", hi: "हि", te: "తె" };

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  const { user } = useAuth();

  const choose = (next: Language) => {
    setLanguage(next);
    if (user) void supabase.from("profiles").update({ language: next }).eq("id", user.id);
  };

  return (
    <div
      role="group"
      aria-label={t("language")}
      className="flex shrink-0 rounded-full border border-border bg-card p-1"
    >
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          aria-label={l.label}
          aria-pressed={language === l.code}
          onClick={() => choose(l.code)}
          className={cn(
            "h-9 min-w-10 cursor-pointer rounded-full px-2.5 text-sm font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
            language === l.code
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {SHORT[l.code]}
        </button>
      ))}
    </div>
  );
}
