import { LANGUAGES, useI18n } from "@/i18n";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      className={cn(
        "flex items-center gap-1 border border-border/70 bg-card/50 px-1 py-0.5",
        className,
      )}
      role="group"
      aria-label={t("common.language")}
    >
      <Globe className="h-3.5 w-3.5 text-muted-foreground ml-1" aria-hidden />
      {LANGUAGES.map((l) => (
        <Button
          variant="ghost"
          size="sm"
          key={l.code}
          type="button"
          onClick={() => setLang(l.code)}
          aria-pressed={lang === l.code}
          title={l.label}
          className={cn(
            "h-7 min-w-8 rounded-sm px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] transition",
            lang === l.code
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l.short}
        </Button>
      ))}
    </div>
  );
}
