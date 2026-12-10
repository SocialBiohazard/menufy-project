"use client";

import { pick, UI } from "@/lib/i18n";
import type { MenuItem } from "@/lib/menu";
import { MENU_UI } from "@/lib/menu-ui";
import { ProgressiveImage } from "../ProgressiveImage";
import { RestaurantFooter } from "../RestaurantFooter";
import { MenuShell, scrollToCategory, useActiveCategory, useKeepActiveTabVisible, useMenu, type LayoutProps } from "../MenuShell";
import { EmptyMenu, HeaderTools, type Category } from "./parts";

/**
 * Printed menu: reads like the card a waiter hands you. Text-led, centred
 * masthead, names and prices joined by dotted leaders, two columns on wide
 * screens. Photos are optional: every dish opens the detail sheet, which shows
 * the photo when there is one.
 */
export function PrintedLayout(props: LayoutProps) {
  return (
    <MenuShell {...props}>
      <PrintedBody />
    </MenuShell>
  );
}

function PrintedBody() {
  const { menu, lang } = useMenu();
  const categories = menu.categories.filter((category) => category.items.length > 0);
  const slogan = pick(menu, "slogan", lang) || menu.businessType;

  return (
    <>
      <div className="mx-auto flex max-w-5xl justify-end px-4 pt-4">
        <HeaderTools />
      </div>
      <header className="mx-auto max-w-3xl px-6 pb-8 pt-4 text-center">
        {menu.logo && (
          <div className="relative mx-auto mb-5 size-[76px] overflow-hidden rounded-full border border-[var(--menu-border)] bg-[var(--menu-surface)]">
            <ProgressiveImage src={menu.logo} alt={menu.businessName} fill sizes="76px" loading="eager" className="object-cover" placeholderClassName="bg-[var(--menu-surface-alt)]" />
          </div>
        )}
        <h1 className="font-display text-[clamp(38px,10vw,64px)] leading-[0.98] tracking-[-0.01em] text-[var(--menu-primary)]">
          {menu.businessName}
        </h1>
        {slogan && <p className="mx-auto mt-3 max-w-md text-[17px] italic leading-snug text-[var(--menu-text-muted)]">{slogan}</p>}
        <Rule className="mt-7" />
        <p className="mt-4 text-[14px] italic text-[var(--menu-text-muted)]">{MENU_UI[lang].tapForDetails}</p>
      </header>

      <SectionIndex categories={categories} />

      <main className="mx-auto max-w-5xl px-6 pb-16 pt-8">
        {categories.length === 0 && <EmptyMenu />}
        <div className="gap-x-16 md:columns-2">
          {categories.map((category) => (
            <PrintedSection key={category.id} category={category} />
          ))}
        </div>
      </main>
      <RestaurantFooter menu={menu} lang={lang} />
    </>
  );
}

/** Double hairline with a small lozenge: the one ornament on the page. */
function Rule({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`mx-auto flex max-w-[220px] items-center gap-3 text-[var(--menu-accent)] ${className}`}>
      <span className="h-[3px] flex-1 border-y border-current opacity-60" />
      <span className="size-1.5 rotate-45 bg-current" />
      <span className="h-[3px] flex-1 border-y border-current opacity-60" />
    </div>
  );
}

function SectionIndex({ categories }: { categories: Category[] }) {
  const { lang } = useMenu();
  const active = useActiveCategory(categories.map((category) => category.id));
  const navRef = useKeepActiveTabVisible(active);
  if (categories.length < 2) return null;
  return (
    <nav
      aria-label={MENU_UI[lang].sections}
      className="sticky top-0 z-20 border-y border-[var(--menu-border)] bg-[color-mix(in_oklab,var(--menu-background)_95%,transparent)] backdrop-blur-md"
    >
      <div ref={navRef} className="no-scrollbar mx-auto flex max-w-5xl gap-6 overflow-x-auto px-6 md:justify-center">
        {categories.map((category) => {
          const on = category.id === active;
          return (
            <button
              key={category.id}
              type="button"
              data-cat={category.id}
              aria-current={on ? "true" : undefined}
              onClick={() => scrollToCategory(category.id)}
              className={`shrink-0 py-3 font-display text-[17px] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--menu-accent)] ${
                on ? "text-[var(--menu-accent)] underline decoration-1 underline-offset-[6px]" : "text-[var(--menu-text-muted)]"
              }`}
            >
              {pick(category, "name", lang)}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function PrintedSection({ category }: { category: Category }) {
  const { lang } = useMenu();
  return (
    <section id={`cat-${category.id}`} className="mb-12 scroll-mt-20 break-inside-avoid-column">
      <h2 className="pb-1 text-center font-display text-[30px] leading-tight text-[var(--menu-primary)]">
        {pick(category, "name", lang)}
      </h2>
      <Rule className="mb-6 mt-3 max-w-[120px]" />
      <ul className="space-y-5">
        {category.items.map((item) => (
          <li key={item.id} className="break-inside-avoid">
            <PrintedItem item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function PrintedItem({ item }: { item: MenuItem }) {
  const { lang, price, openItem } = useMenu();
  const t = UI[lang];
  const description = pick(item, "description", lang);
  const marks = [item.isNew && t.new, item.isFeatured && t.featured, !item.isAvailable && t.unavailable].filter(Boolean);
  return (
    <button
      type="button"
      onClick={() => openItem(item)}
      className={`block w-full text-start focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--menu-accent)] ${item.isAvailable ? "" : "opacity-55"}`}
    >
      <span className="flex items-baseline gap-2">
        <span className="text-[19px] font-semibold leading-snug">
          {pick(item, "name", lang)}

        </span>
        <span aria-hidden className="min-w-6 flex-1 translate-y-[-4px] border-b-2 border-dotted border-[color-mix(in_oklab,var(--menu-text-muted)_55%,transparent)]" />
        <span className="shrink-0 text-[18px] font-semibold tabular-nums">{price(item.price)}</span>
      </span>
      {(description || marks.length > 0) && (
        <span className="mt-1 block max-w-[52ch] pe-16 text-[15.5px] italic leading-snug text-[var(--menu-text-muted)]">
          {marks.length > 0 && <span className="me-2 not-italic text-[13px] font-semibold text-[var(--menu-accent)]">{marks.join(", ")}</span>}
          {description && <span className="line-clamp-3">{description}</span>}
        </span>
      )}
    </button>
  );
}
