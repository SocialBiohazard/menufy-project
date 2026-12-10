"use client";

import type { MenuData, MenuItem } from "@/lib/menu";
import { UI, pick } from "@/lib/i18n";
import { MenuLanguageSwitcher } from "../MenuLanguageSwitcher";
import { ProgressiveImage } from "../ProgressiveImage";
import {
  ItemMarks,
  SearchButton,
  scrollToCategory,
  useActiveCategory,
  useKeepActiveTabVisible,
  useMenu,
} from "../MenuShell";

export type Category = MenuData["categories"][number];

/** Language + search, for the top corner of any header. */
export function HeaderTools({ light = false }: { light?: boolean }) {
  const { lang, setLang, enabledLangs } = useMenu();
  return (
    <div className="flex items-center gap-2">
      <SearchButton light={light} />
      <MenuLanguageSwitcher languages={enabledLangs} language={lang} onChange={setLang} light={light} />
    </div>
  );
}

/** Full-bleed cover photo with the restaurant's name over it. */
export function CoverHeader({ height = "var(--menu-hero-height)" }: { height?: string }) {
  const { menu, lang } = useMenu();
  const slogan = pick(menu, "slogan", lang) || menu.businessType;
  return (
    <header
      className="relative flex min-h-[260px] w-full items-end overflow-hidden bg-[var(--menu-primary)]"
      style={{ height }}
    >
      {menu.coverImage ? (
        <ProgressiveImage
          src={menu.coverImage}
          alt=""
          fill
          preload
          quality={60}
          sizes="100vw"
          placeholderClassName="bg-[var(--menu-primary)]"
          className="object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(160deg, var(--menu-secondary) 0%, var(--menu-primary) 70%)",
          }}
        />
      )}
      <div aria-hidden className="absolute inset-0" style={{ background: "var(--menu-hero-scrim)" }} />
      <div className="absolute inset-x-0 top-0 z-10 flex justify-end p-4">
        <HeaderTools light />
      </div>
      <div className="relative z-10 mx-auto w-full max-w-3xl px-5 pb-7">
        {menu.logo && (
          <div className="mb-4 size-[68px] overflow-hidden rounded-full bg-white/15 shadow-lg ring-2 ring-white/85">
            <ProgressiveImage
              src={menu.logo}
              alt={menu.businessName}
              width={68}
              height={68}
              loading="eager"
              placeholderClassName="bg-white/15"
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <h1 className="font-display text-[clamp(32px,8vw,48px)] font-semibold leading-[1.02] tracking-[-0.02em] text-white">
          {menu.businessName}
        </h1>
        {slogan && <p className="mt-2 max-w-md text-[15px] leading-snug text-white/85">{slogan}</p>}
      </div>
    </header>
  );
}

/** Sticky, horizontally scrolling section tabs with an underline marker. */
export function SectionTabs({ categories, showSearch = false }: { categories: Category[]; showSearch?: boolean }) {
  const { lang } = useMenu();
  const active = useActiveCategory(categories.map((category) => category.id));
  const navRef = useKeepActiveTabVisible(active);
  if (categories.length < 2) return null;
  return (
    <nav
      aria-label="Menu sections"
      className="sticky top-0 z-20 border-b border-[var(--menu-border)] bg-[color-mix(in_oklab,var(--menu-background)_94%,transparent)] backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-3xl items-center">
        <div ref={navRef} className="no-scrollbar flex flex-1 gap-1 overflow-x-auto px-3">
          {categories.map((category) => {
            const on = category.id === active;
            return (
              <button
                key={category.id}
                type="button"
                data-cat={category.id}
                aria-current={on ? "true" : undefined}
                onClick={() => scrollToCategory(category.id)}
                className={`relative shrink-0 px-2.5 py-3.5 text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--menu-accent)] ${
                  on ? "font-semibold text-[var(--menu-text)]" : "text-[var(--menu-text-muted)]"
                }`}
              >
                {pick(category, "name", lang)}
                <span
                  aria-hidden
                  className={`absolute inset-x-2.5 bottom-0 h-[3px] rounded-t-full bg-[var(--menu-accent)] transition-opacity ${on ? "opacity-100" : "opacity-0"}`}
                />
              </button>
            );
          })}
        </div>
        {showSearch && (
          <div className="shrink-0 py-1.5 pe-3 ps-1">
            <SearchButton />
          </div>
        )}
      </div>
    </nav>
  );
}

/** One dish as a tappable row: text first, photo at the end. */
export function ItemRow({ item, eager = false }: { item: MenuItem; eager?: boolean }) {
  const { lang, price, openItem } = useMenu();
  const name = pick(item, "name", lang);
  const description = pick(item, "description", lang);
  return (
    <button
      type="button"
      onClick={() => openItem(item)}
      className={`group flex w-full items-center gap-4 py-4 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--menu-accent)] ${item.isAvailable ? "" : "opacity-55"}`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[17px] font-semibold leading-snug">{name}</span>
        {description && (
          <span className="mt-1 line-clamp-2 text-[14px] leading-snug text-[var(--menu-text-muted)]">
            {description}
          </span>
        )}
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2">
          <span className="text-[16px] font-semibold tabular-nums text-[var(--menu-accent)]">{price(item.price)}</span>
          <ItemMarks item={item} />
        </span>
      </span>
      {item.imageUrl && (
        <span
          className="relative size-[92px] shrink-0 overflow-hidden bg-[var(--menu-surface-alt)]"
          style={{ borderRadius: "calc(var(--menu-radius-card) - 4px)" }}
        >
          <ProgressiveImage
            src={item.imageUrl}
            alt=""
            fill
            sizes="92px"
            loading={eager ? "eager" : "lazy"}
            placeholderClassName="bg-[var(--menu-surface-alt)]"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </span>
      )}
    </button>
  );
}

export function EmptyMenu() {
  const { lang } = useMenu();
  return (
    <div className="flex min-h-[30vh] items-center justify-center px-6 text-center">
      <p className="font-display text-xl text-[var(--menu-text-muted)]">{UI[lang].emptyMenu}</p>
    </div>
  );
}
