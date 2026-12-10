"use client";

import { Languages } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LANG_LABELS, LANGUAGE_NAMES, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Language picker for diner pages. `light` sits over a photo; `inci` keeps
 * İnci's burgundy/gold button exactly as approved. Everything else takes the
 * menu style's own colours (it used to be hard-wired to İnci's burgundy, which
 * leaked into every other style).
 */
export function MenuLanguageSwitcher({
  languages,
  language,
  onChange,
  light = false,
  inci = false,
}: {
  languages: Lang[];
  language: Lang;
  onChange: (language: Lang) => void;
  light?: boolean;
  inci?: boolean;
}) {
  if (languages.length < 2) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        aria-label={`Language: ${LANGUAGE_NAMES[language]}`}
        title={LANGUAGE_NAMES[language]}
        className={cn(
          "inline-flex h-11 shrink-0 items-center justify-center rounded-full border shadow-sm outline-none backdrop-blur transition-colors focus-visible:ring-2 focus-visible:ring-offset-2",
          inci ? "w-11" : "gap-1.5 px-3.5 text-[13px] font-semibold",
          light
            ? "border-white/25 bg-black/30 text-white hover:bg-black/45 focus-visible:ring-white"
            : inci
              ? "border-[#882634]/15 bg-white text-[#681a27] hover:bg-[#fff8ea] focus-visible:ring-[#882634]"
              : "border-[var(--menu-border)] bg-[var(--menu-surface)] text-[var(--menu-text)] hover:bg-[var(--menu-surface-alt)] focus-visible:ring-[var(--menu-accent)]",
        )}
      >
        <Languages className={inci ? "size-5" : "size-4"} aria-hidden="true" />
        {!inci && <span>{LANG_LABELS[language]}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 rounded-2xl p-2">
        <DropdownMenuRadioGroup
          value={language}
          onValueChange={(value) => onChange(value as Lang)}
          className="grid grid-cols-5 gap-1"
        >
          {languages.map((entry) => (
            <DropdownMenuRadioItem
              key={entry}
              value={entry}
              closeOnClick
              title={LANGUAGE_NAMES[entry]}
              className={cn(
                "h-10 min-w-0 justify-center rounded-full p-0 text-[11px] font-bold [&>span]:hidden",
                inci
                  ? "text-[#882634]/65 data-checked:bg-[#d5a95d] data-checked:text-[#3c1017]"
                  : "text-foreground/60 data-checked:bg-foreground data-checked:text-background",
              )}
            >
              {LANG_LABELS[entry]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
