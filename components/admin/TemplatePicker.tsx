"use client";

import { Check } from "lucide-react";
import { usePanelI18n } from "@/components/shared/PanelI18nProvider";
import { layoutsForStyle, resolveMenuLayout, type MenuLayoutId } from "@/lib/menu-layouts";
import { THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";

/**
 * Two independent pickers: the page LAYOUT (structure) and the STYLE (colours
 * and type). Each layout card shows a small wireframe of the page so the
 * difference is visible before publishing.
 */
export function TemplatePicker({
  styleId,
  layout,
  onStyle,
  onLayout,
  disabled,
}: {
  styleId: string;
  layout: MenuLayoutId | null;
  onStyle: (id: string) => void;
  onLayout: (id: MenuLayoutId) => void;
  disabled?: boolean;
}) {
  const { t } = usePanelI18n();
  const style = THEMES[styleId];
  const effective = resolveMenuLayout(layout, styleId, style?.layout);
  const layouts = layoutsForStyle(styleId);

  return (
    <div className="flex flex-col gap-6">
      <fieldset disabled={disabled} className="flex flex-col gap-3">
        <legend className="text-sm font-medium">{t("Page layout")}</legend>
        <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
          {layouts.map((option) => {
            const selected = option.id === effective;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onLayout(option.id)}
                className={cn(
                  "group flex gap-3 rounded-xl border p-3 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60",
                  selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/50",
                )}
              >
                <LayoutSketch id={option.id} />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                    {t(option.label)}
                    {selected && <Check className="size-4 text-primary" aria-hidden />}
                  </span>
                  <span className="text-xs leading-snug text-muted-foreground">{t(option.blurb)}</span>
                  <span className="text-xs leading-snug text-foreground/80">{t(option.bestFor)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset disabled={disabled} className="flex flex-col gap-3">
        <legend className="text-sm font-medium">{t("Colours and fonts")}</legend>
        <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
          {Object.entries(THEMES).map(([id, theme]) => {
            const selected = id === styleId;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onStyle(id)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-2.5 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60",
                  selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/50",
                )}
              >
                <span
                  aria-hidden
                  className="flex h-11 w-14 shrink-0 items-end gap-1 overflow-hidden rounded-lg border p-1.5"
                  style={{ background: theme.colors.background, borderColor: theme.colors.border }}
                >
                  <span className="h-full w-2.5 rounded-sm" style={{ background: theme.colors.primary }} />
                  <span className="h-2/3 w-2.5 rounded-sm" style={{ background: theme.colors.accent }} />
                  <span className="h-1/2 w-2.5 rounded-sm" style={{ background: theme.colors.surface, outline: `1px solid ${theme.colors.border}` }} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                    <span style={{ fontFamily: `${theme.fonts.display}, serif` }}>{theme.label}</span>
                    {selected && <Check className="size-4 text-primary" aria-hidden />}
                  </span>
                  <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">{t(theme.blurb)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <p className="rounded-lg bg-muted/60 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
        {t("Changing the layout or the colours keeps every category, dish, photo and translation. Guests see the change after you publish.")}
      </p>
    </div>
  );
}

/** Tiny wireframe of each layout, drawn in the admin's own colours. */
function LayoutSketch({ id }: { id: MenuLayoutId }) {
  const box = "fill-muted-foreground/25";
  const ink = "fill-muted-foreground/60";
  const accent = "fill-primary/70";
  return (
    <svg viewBox="0 0 56 72" aria-hidden className="h-[72px] w-14 shrink-0 rounded-md border bg-background">
      {id === "list" && (
        <>
          <rect x="0" y="0" width="56" height="18" className={box} />
          <rect x="5" y="12" width="22" height="3" rx="1" className="fill-background" />
          {[24, 39, 54].map((y) => (
            <g key={y}>
              <rect x="5" y={y} width="26" height="3" rx="1" className={ink} />
              <rect x="5" y={y + 5} width="18" height="2" rx="1" className={box} />
              <rect x="5" y={y + 9} width="10" height="2.5" rx="1" className={accent} />
              <rect x="38" y={y} width="13" height="12" rx="2" className={box} />
            </g>
          ))}
        </>
      )}
      {id === "grid" && (
        <>
          <rect x="0" y="0" width="56" height="14" className={box} />
          <rect x="5" y="17" width="20" height="16" rx="2" className={accent} />
          <rect x="27" y="17" width="20" height="16" rx="2" className={box} />
          <rect x="49" y="17" width="7" height="16" rx="2" className={box} />
          {[38, 55].map((y) => (
            <g key={y}>
              <rect x="5" y={y} width="21" height="11" rx="2" className={box} />
              <rect x="30" y={y} width="21" height="11" rx="2" className={box} />
              <rect x="5" y={y + 13} width="14" height="2" rx="1" className={ink} />
              <rect x="30" y={y + 13} width="14" height="2" rx="1" className={ink} />
            </g>
          ))}
        </>
      )}
      {id === "printed" && (
        <>
          <rect x="16" y="6" width="24" height="4" rx="1" className={ink} />
          <rect x="22" y="13" width="12" height="1.2" className={accent} />
          <rect x="20" y="20" width="16" height="3" rx="1" className={ink} />
          {[29, 38, 47, 56].map((y) => (
            <g key={y}>
              <rect x="6" y={y} width="16" height="2.5" rx="1" className={ink} />
              <rect x="24" y={y + 1.5} width="16" height="0.8" className={box} />
              <rect x="42" y={y} width="8" height="2.5" rx="1" className={ink} />
              <rect x="6" y={y + 4} width="22" height="1.6" rx="0.8" className={box} />
            </g>
          ))}
        </>
      )}
      {id === "categories" && (
        <>
          <rect x="0" y="0" width="56" height="14" className={box} />
          {[18, 37, 56].map((y, row) => (
            <g key={y}>
              <rect x="5" y={y} width="21" height={row === 2 ? 16 : 17} rx="2.5" className={row === 0 ? accent : box} />
              <rect x="30" y={y} width="21" height={row === 2 ? 16 : 17} rx="2.5" className={box} />
            </g>
          ))}
        </>
      )}
      {id === "inci" && (
        <>
          <rect x="0" y="0" width="56" height="30" className="fill-[#882634]/70" />
          <rect x="16" y="20" width="24" height="3" rx="1" className="fill-[#d5a95d]" />
          {[35, 47, 59].map((y) => (
            <rect key={y} x="5" y={y} width="46" height="9" rx="3" className="fill-[#e3cead]" />
          ))}
        </>
      )}
    </svg>
  );
}
