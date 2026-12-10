"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "motion/react";
import { Search, X } from "lucide-react";
import type { MenuData, MenuItem } from "@/lib/menu";
import { type Lang, UI, allergenName, formatPrice, isRtl, pick } from "@/lib/i18n";
import { MENU_UI, searchKey } from "@/lib/menu-ui";
import { formatPortion } from "@/lib/portion";
import { type ThemeTokens, themeToCssVars } from "@/lib/themes";
import { ProgressiveImage } from "./ProgressiveImage";

/* ------------------------------------------------------------------ */
/* Shared state for every layout: language, the open dish, search.     */
/* ------------------------------------------------------------------ */

interface MenuContextValue {
  menu: MenuData;
  lang: Lang;
  setLang: (lang: Lang) => void;
  enabledLangs: Lang[];
  openItem: (item: MenuItem) => void;
  openSearch: () => void;
  price: (value: number) => string;
}

const MenuContext = createContext<MenuContextValue | null>(null);

export function useMenu() {
  const value = useContext(MenuContext);
  if (!value) throw new Error("useMenu must be used inside <MenuShell>");
  return value;
}

export interface LayoutProps {
  menu: MenuData;
  theme: ThemeTokens;
  enabledLangs: Lang[];
  defaultLang: Lang;
}

export function MenuShell({
  menu,
  theme,
  enabledLangs,
  defaultLang,
  className = "",
  children,
}: LayoutProps & { className?: string; children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(defaultLang);
  const [item, setItem] = useState<MenuItem | null>(null);
  const [searching, setSearching] = useState(false);
  const style = useMemo(() => themeToCssVars(theme), [theme]);
  const rtl = isRtl(lang);

  const price = useCallback(
    (value: number) => formatPrice(value, menu.currencyCode, lang),
    [menu.currencyCode, lang],
  );

  const value = useMemo<MenuContextValue>(
    () => ({
      menu,
      lang,
      setLang,
      enabledLangs,
      openItem: setItem,
      openSearch: () => setSearching(true),
      price,
    }),
    [menu, lang, enabledLangs, price],
  );

  return (
    <MenuContext.Provider value={value}>
      <div
        dir={rtl ? "rtl" : "ltr"}
        lang={lang}
        style={style}
        data-mode={theme.mode}
        className={`menu-scroll min-h-full bg-[var(--menu-background)] font-body text-[var(--menu-text)] ${className}`}
      >
        {children}
        <SearchPanel open={searching} onClose={() => setSearching(false)} />
        <ItemSheet item={item} onClose={() => setItem(null)} />
      </div>
    </MenuContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

/** "New", "Featured", "Sold out" marks. Sentence case, never shouty. */
export function ItemMarks({ item, className = "" }: { item: MenuItem; className?: string }) {
  const { lang } = useMenu();
  const t = UI[lang];
  if (!item.isNew && !item.isFeatured && item.isAvailable) return null;
  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
      {item.isNew && (
        <span className="rounded-full bg-[var(--menu-accent)] px-2 py-0.5 text-[11px] font-semibold leading-4 text-[var(--menu-accent-text)]">
          {t.new}
        </span>
      )}
      {item.isFeatured && (
        <span className="rounded-full border border-[color-mix(in_oklab,var(--menu-accent)_45%,transparent)] px-2 py-0.5 text-[11px] font-semibold leading-4 text-[var(--menu-accent)]">
          {t.featured}
        </span>
      )}
      {!item.isAvailable && (
        <span className="rounded-full bg-[var(--menu-surface-alt)] px-2 py-0.5 text-[11px] font-semibold leading-4 text-[var(--menu-text-muted)]">
          {t.unavailable}
        </span>
      )}
    </span>
  );
}

export function SearchButton({ light = false }: { light?: boolean }) {
  const { lang, openSearch } = useMenu();
  return (
    <button
      type="button"
      onClick={openSearch}
      aria-label={MENU_UI[lang].search}
      title={MENU_UI[lang].search}
      className={
        light
          ? "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/30 text-white backdrop-blur transition-colors hover:bg-black/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          : "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-[var(--menu-border)] bg-[var(--menu-surface)] text-[var(--menu-text)] transition-colors hover:bg-[var(--menu-surface-alt)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--menu-accent)]"
      }
    >
      <Search className="size-[18px]" aria-hidden />
    </button>
  );
}

/** Which category section is on screen, for sticky navs. */
export function useActiveCategory(ids: string[]) {
  const [active, setActive] = useState<string | null>(ids[0] ?? null);
  const key = ids.join("|");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id.replace("cat-", ""));
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    key.split("|").forEach((id) => {
      const element = document.getElementById(`cat-${id}`);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [key]);
  return active;
}

export function scrollToCategory(id: string) {
  document.getElementById(`cat-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Keeps the active tab of a horizontal nav in view. */
export function useKeepActiveTabVisible(active: string | null) {
  const navRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active || !navRef.current) return;
    const tab = navRef.current.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    tab?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [active]);
  return navRef;
}

/* ------------------------------------------------------------------ */
/* Dish detail sheet                                                   */
/* ------------------------------------------------------------------ */

function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}

/** Lets the phone's back gesture close an overlay instead of leaving the menu. */
function useBackToClose(open: boolean, onClose: () => void, key: string) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    window.history.pushState({ menuOverlay: key }, "");
    let poppedByBack = false;
    const onPop = () => {
      poppedByBack = true;
      closeRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      if (!poppedByBack && window.history.state?.menuOverlay === key) window.history.back();
    };
  }, [open, key]);
}

function ItemSheet({ item, onClose }: { item: MenuItem | null; onClose: () => void }) {
  const reduceMotion = useReducedMotion();
  const dragControls = useDragControls();
  const closeButton = useRef<HTMLButtonElement>(null);
  const open = !!item;
  useBodyScrollLock(open);
  useBackToClose(open, onClose, "item");

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeButton.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  const spring = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, damping: 34, stiffness: 340, mass: 0.9 };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="sheet"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          initial={{ opacity: 1 }}
          exit={{ opacity: 1 }}
        >
          <motion.button
            type="button"
            aria-label={MENU_UI.en.close}
            tabIndex={-1}
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-black/45"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.2 }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-item-title"
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 650) onClose();
            }}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={spring}
            className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden bg-[var(--menu-surface)] text-[var(--menu-text)] shadow-2xl sm:mb-6 sm:max-h-[86dvh]"
            style={{
              borderTopLeftRadius: "max(var(--menu-radius-card), 18px)",
              borderTopRightRadius: "max(var(--menu-radius-card), 18px)",
              borderBottomLeftRadius: "var(--sheet-bottom-radius, 0px)",
              borderBottomRightRadius: "var(--sheet-bottom-radius, 0px)",
            }}
          >
            <SheetBody
              item={item}
              onClose={onClose}
              closeButton={closeButton}
              startDrag={(event) => dragControls.start(event)}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SheetBody({
  item,
  onClose,
  closeButton,
  startDrag,
}: {
  item: MenuItem;
  onClose: () => void;
  closeButton: React.RefObject<HTMLButtonElement | null>;
  startDrag: (event: React.PointerEvent) => void;
}) {
  const { lang, price } = useMenu();
  const t = UI[lang];
  const name = pick(item, "name", lang);
  const description = pick(item, "description", lang);
  const portion = formatPortion(item.portionAmount, item.portionUnit);
  const nutrition = item.nutrition;
  const facts = nutrition
    ? ([
        ["kcal", nutrition.energyKcal],
        ["Protein", nutrition.protein != null ? `${nutrition.protein} g` : null],
        ["Carb.", nutrition.carbohydrate != null ? `${nutrition.carbohydrate} g` : null],
        ["Fat", nutrition.fat != null ? `${nutrition.fat} g` : null],
      ].filter(([, v]) => v != null) as [string, string | number][])
    : [];

  return (
    <>
      <div
        onPointerDown={startDrag}
        className="relative shrink-0 touch-none select-none"
      >
        {item.imageUrl ? (
          <div className="relative aspect-[4/3] w-full bg-[var(--menu-surface-alt)]">
            <ProgressiveImage
              src={item.imageUrl}
              alt={name}
              fill
              sizes="(min-width: 640px) 512px, 100vw"
              loading="eager"
              placeholderClassName="bg-[var(--menu-surface-alt)]"
              className="object-cover"
              draggable={false}
            />
          </div>
        ) : (
          <div className="h-10" />
        )}
        <span
          aria-hidden
          className={`absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full ${item.imageUrl ? "bg-white/80 shadow" : "bg-[var(--menu-border)]"}`}
        />
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          onPointerDown={(event) => event.stopPropagation()}
          aria-label={MENU_UI[lang].close}
          className="absolute end-3 top-3 inline-flex size-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition-colors hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--menu-accent)]"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="menu-item-title"
            className="font-display text-[26px] font-semibold leading-[1.1] tracking-[-0.015em]"
          >
            {name}
          </h2>
          <span className="shrink-0 pt-1 font-display text-[20px] font-semibold tabular-nums text-[var(--menu-accent)]">
            {price(item.price)}
          </span>
        </div>
        <ItemMarks item={item} className="mt-2.5" />
        {description && (
          <p className="mt-3 max-w-[62ch] whitespace-pre-line text-[15.5px] leading-relaxed text-[var(--menu-text-muted)]">
            {description}
          </p>
        )}

        {(portion || facts.length > 0) && (
          <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-3 border-t border-[var(--menu-border)] pt-4 text-sm">
            {portion && (
              <div>
                <dt className="text-[12px] text-[var(--menu-text-muted)]">{lang === "tr" ? "Porsiyon" : "Portion"}</dt>
                <dd className="font-semibold tabular-nums">{portion}</dd>
              </div>
            )}
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[12px] text-[var(--menu-text-muted)]">{label}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        {item.allergens.length > 0 && (
          <div className="mt-5 border-t border-[var(--menu-border)] pt-4">
            <h3 className="text-[13px] font-semibold text-[var(--menu-text-muted)]">{t.allergens}</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {item.allergens.map((entry) => (
                <li
                  key={entry.allergenId}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--menu-border)] bg-[var(--menu-surface-alt)] px-2.5 py-1 text-[13px]"
                >
                  <span aria-hidden>{entry.allergen.icon}</span>
                  {allergenName(entry.allergen, lang)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

function SearchPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { menu, lang, price, openItem } = useMenu();
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useBodyScrollLock(open);
  useBackToClose(open, onClose, "search");

  // Start every search empty: reset when the panel opens (during render, not in an effect).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setQuery("");
  }

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => input.current?.focus(), 30);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const needle = searchKey(query.trim());
    if (needle.length < 2) return [];
    return menu.categories
      .map((category) => ({
        category,
        items: category.items.filter((item) =>
          [pick(item, "name", lang), item.name, pick(item, "description", lang)].some((text) =>
            searchKey(text).includes(needle),
          ),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [menu.categories, query, lang]);

  const ui = MENU_UI[lang];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={ui.search}
          className="fixed inset-0 z-40 flex flex-col bg-[var(--menu-background)]"
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.18 }}
        >
          <div className="border-b border-[var(--menu-border)] bg-[var(--menu-surface)]">
            <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
              <label className="flex h-12 flex-1 items-center gap-2.5 rounded-full border border-[var(--menu-border)] bg-[var(--menu-background)] px-4 focus-within:border-[var(--menu-accent)]">
                <Search className="size-[18px] shrink-0 text-[var(--menu-text-muted)]" aria-hidden />
                <input
                  ref={input}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={ui.search}
                  enterKeyHint="search"
                  className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-[var(--menu-text-muted)] [&::-webkit-search-cancel-button]:appearance-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      input.current?.focus();
                    }}
                    aria-label={ui.close}
                    className="-me-2 grid size-9 shrink-0 place-items-center rounded-full text-[var(--menu-text-muted)] focus-visible:outline-2 focus-visible:outline-[var(--menu-accent)]"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                )}
              </label>
              <button
                type="button"
                onClick={onClose}
                className="h-12 shrink-0 rounded-full px-3 text-[15px] font-semibold text-[var(--menu-accent)] focus-visible:outline-2 focus-visible:outline-[var(--menu-accent)]"
              >
                {ui.close}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain">
            <div className="mx-auto max-w-2xl px-4 pb-10">
              {query.trim().length >= 2 && results.length === 0 && (
                <p className="pt-10 text-center text-[15px] text-[var(--menu-text-muted)]">{ui.noResults}</p>
              )}
              {results.map(({ category, items }) => (
                <section key={category.id} className="pt-5">
                  <h2 className="pb-1 text-[13px] font-semibold text-[var(--menu-text-muted)]">
                    {pick(category, "name", lang)}
                  </h2>
                  <ul>
                    {items.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            window.setTimeout(() => openItem(item), 60);
                          }}
                          className="flex w-full items-center gap-3 border-b border-[var(--menu-border)] py-3 text-start"
                        >
                          {item.imageUrl && (
                            <span className="relative size-12 shrink-0 overflow-hidden rounded-[10px] bg-[var(--menu-surface-alt)]">
                              <ProgressiveImage src={item.imageUrl} alt="" fill sizes="48px" className="object-cover" placeholderClassName="bg-[var(--menu-surface-alt)]" />
                            </span>
                          )}
                          <span className="min-w-0 flex-1 truncate text-[16px] font-medium">{pick(item, "name", lang)}</span>
                          <span className="shrink-0 tabular-nums text-[15px] font-semibold text-[var(--menu-accent)]">
                            {price(item.price)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
