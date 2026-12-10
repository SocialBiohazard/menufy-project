"use client";

import { pick, UI } from "@/lib/i18n";
import type { MenuItem } from "@/lib/menu";
import { ProgressiveImage } from "../ProgressiveImage";
import { RestaurantFooter } from "../RestaurantFooter";
import { ItemMarks, MenuShell, useMenu, type LayoutProps } from "../MenuShell";
import { CoverHeader, EmptyMenu, SectionTabs } from "./parts";

/**
 * Photo grid: the food is the interface. A swipeable strip of featured dishes
 * (big portrait cards), then every section as a two-column photo grid. Dishes
 * without a photo get a typographic tile so the grid never shows holes.
 */
export function GridLayout(props: LayoutProps) {
  return (
    <MenuShell {...props}>
      <GridBody />
    </MenuShell>
  );
}

function GridBody() {
  const { menu, lang } = useMenu();
  const categories = menu.categories.filter((category) => category.items.length > 0);
  const all = categories.flatMap((category) => category.items);
  const featured = (all.some((item) => item.isFeatured && item.imageUrl)
    ? all.filter((item) => item.isFeatured && item.imageUrl)
    : []
  ).slice(0, 8);

  return (
    <>
      <CoverHeader height="min(var(--menu-hero-height), 380px)" />
      {featured.length > 0 && <FeaturedStrip items={featured} />}
      <SectionTabs categories={categories} showSearch />
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
        {categories.length === 0 && <EmptyMenu />}
        {categories.map((category, sectionIndex) => (
          <section key={category.id} id={`cat-${category.id}`} className="scroll-mt-16 pt-8 first:pt-0">
            <div className="flex items-baseline justify-between gap-4 pb-4">
              <h2 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.02em]">
                {pick(category, "name", lang)}
              </h2>
              <span className="shrink-0 text-[13px] tabular-nums text-[var(--menu-text-muted)]">
                {category.items.length}
              </span>
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3">
              {category.items.map((item, index) => (
                <li key={item.id}>
                  <GridTile item={item} eager={sectionIndex === 0 && index < 4} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <RestaurantFooter menu={menu} lang={lang} />
    </>
  );
}

function FeaturedStrip({ items }: { items: MenuItem[] }) {
  const { lang, price, openItem } = useMenu();
  return (
    <section aria-label={UI[lang].featured} className="pb-2 pt-6">
      <h2 className="mx-auto max-w-3xl px-5 pb-3 font-display text-[20px] font-semibold tracking-[-0.01em]">
        {UI[lang].featured}
      </h2>
      <ul className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 sm:mx-auto sm:max-w-3xl">
        {items.map((item) => (
          <li key={item.id} className="w-[68vw] max-w-[260px] shrink-0 snap-start">
            <button
              type="button"
              onClick={() => openItem(item)}
              className="group relative block aspect-[4/5] w-full overflow-hidden bg-[var(--menu-surface-alt)] text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--menu-accent)]"
              style={{ borderRadius: "calc(var(--menu-radius-card) + 6px)" }}
            >
              <ProgressiveImage
                src={item.imageUrl!}
                alt=""
                fill
                sizes="260px"
                loading="eager"
                placeholderClassName="bg-[var(--menu-surface-alt)]"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <span
                aria-hidden
                className="absolute inset-0"
                style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,.72) 100%)" }}
              />
              <span className="absolute inset-x-0 bottom-0 p-4 text-white">
                <span className="block font-display text-[20px] font-semibold leading-tight">{pick(item, "name", lang)}</span>
                <span className="mt-1 block text-[15px] font-medium tabular-nums text-white/90">{price(item.price)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GridTile({ item, eager }: { item: MenuItem; eager: boolean }) {
  const { lang, price, openItem } = useMenu();
  const name = pick(item, "name", lang);
  return (
    <button
      type="button"
      onClick={() => openItem(item)}
      className={`group block w-full text-start focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--menu-accent)] ${item.isAvailable ? "" : "opacity-55"}`}
    >
      <span
        className="relative block aspect-square w-full overflow-hidden bg-[var(--menu-surface-alt)]"
        style={{ borderRadius: "var(--menu-radius-card)" }}
      >
        {item.imageUrl ? (
          <ProgressiveImage
            src={item.imageUrl}
            alt=""
            fill
            sizes="(min-width: 640px) 240px, 50vw"
            loading={eager ? "eager" : "lazy"}
            placeholderClassName="bg-[var(--menu-surface-alt)]"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <span
            aria-hidden
            className="absolute inset-0 flex items-center justify-center font-display text-[64px] font-semibold leading-none text-[color-mix(in_oklab,var(--menu-accent)_70%,var(--menu-surface-alt))]"
          >
            {name.trim().charAt(0).toLocaleUpperCase(lang)}
          </span>
        )}
        {(item.isNew || !item.isAvailable) && (
          <span className="absolute start-2 top-2">
            <ItemMarks item={{ ...item, isFeatured: false }} />
          </span>
        )}
      </span>
      <span className="mt-2.5 line-clamp-2 block text-[15px] font-semibold leading-snug">{name}</span>
      <span className="mt-0.5 block text-[15px] font-medium tabular-nums text-[var(--menu-accent)]">{price(item.price)}</span>
    </button>
  );
}
