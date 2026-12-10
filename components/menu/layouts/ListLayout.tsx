"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { pick } from "@/lib/i18n";
import { countLabel } from "@/lib/menu-ui";
import { RestaurantFooter } from "../RestaurantFooter";
import { MenuShell, useMenu, type LayoutProps } from "../MenuShell";
import { CoverHeader, EmptyMenu, ItemRow, SectionTabs, type Category } from "./parts";

/**
 * Card list: cover photo, sticky section tabs, then each section as one card
 * of rows (text first, photo at the end). Honors the restaurant's "accordion"
 * navigation setting.
 */
export function ListLayout(props: LayoutProps) {
  return (
    <MenuShell {...props}>
      <ListBody />
    </MenuShell>
  );
}

function ListBody() {
  const { menu, lang } = useMenu();
  const categories = menu.categories.filter((category) => category.items.length > 0);
  const accordion = menu.categoryNavigationStyle === "ACCORDION";

  return (
    <>
      <CoverHeader />
      {!accordion && <SectionTabs categories={categories} showSearch />}
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
        {categories.length === 0 && <EmptyMenu />}
        {categories.map((category, index) =>
          accordion ? (
            <AccordionSection key={category.id} category={category} first={index === 0} />
          ) : (
            <section key={category.id} id={`cat-${category.id}`} className="scroll-mt-16 pt-6 first:pt-0">
              <h2 className="px-1 pb-3 font-display text-[26px] font-semibold leading-tight tracking-[-0.015em] text-[var(--menu-primary)]">
                {pick(category, "name", lang)}
              </h2>
              <SectionCard category={category} eager={index === 0} />
            </section>
          ),
        )}
      </main>
      <RestaurantFooter menu={menu} lang={lang} />
    </>
  );
}

function SectionCard({ category, eager }: { category: Category; eager: boolean }) {
  return (
    <div
      className="divide-y divide-[var(--menu-border)] border border-[var(--menu-border)] bg-[var(--menu-surface)] px-4"
      style={{ borderRadius: "var(--menu-radius-card)", boxShadow: "var(--menu-shadow)" }}
    >
      {category.items.map((item, index) => (
        <ItemRow key={item.id} item={item} eager={eager && index < 4} />
      ))}
    </div>
  );
}

function AccordionSection({ category, first }: { category: Category; first: boolean }) {
  const { lang } = useMenu();
  const [open, setOpen] = useState(first);
  const panelId = `panel-${category.id}`;
  return (
    <section className="border-b border-[var(--menu-border)] py-2 last:border-0">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between gap-3 px-1 py-3 text-start focus-visible:outline-2 focus-visible:outline-[var(--menu-accent)]"
        >
          <span className="font-display text-[24px] font-semibold leading-tight tracking-[-0.01em] text-[var(--menu-primary)]">
            {pick(category, "name", lang)}
          </span>
          <span className="flex items-center gap-2 text-[var(--menu-text-muted)]">
            <span className="text-[13px]">{countLabel(lang, category.items.length)}</span>
            <ChevronDown className={`size-5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
          </span>
        </button>
      </h2>
      {open && (
        <div id={panelId} className="pb-4">
          <SectionCard category={category} eager={first} />
        </div>
      )}
    </section>
  );
}
