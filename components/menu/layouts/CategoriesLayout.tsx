"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { pick } from "@/lib/i18n";
import { MENU_UI, countLabel } from "@/lib/menu-ui";
import { ProgressiveImage } from "../ProgressiveImage";
import { RestaurantFooter } from "../RestaurantFooter";
import { MenuShell, SearchButton, useMenu, type LayoutProps } from "../MenuShell";
import { CoverHeader, EmptyMenu, ItemRow, type Category } from "./parts";

/**
 * Category tiles: the menu opens on big section tiles, a guest taps one and
 * gets just that section. Good for long menus where a single scroll would be
 * endless. The phone's back gesture returns to the tiles.
 */
export function CategoriesLayout(props: LayoutProps) {
  return (
    <MenuShell {...props}>
      <CategoriesBody />
    </MenuShell>
  );
}

function tileImage(category: Category) {
  return category.imageUrl || category.items.find((item) => item.imageUrl)?.imageUrl || null;
}

function CategoriesBody() {
  const { menu, lang } = useMenu();
  const categories = menu.categories.filter((category) => category.items.length > 0);
  const [openId, setOpenId] = useState<string | null>(null);
  const tilesScroll = useRef(0);
  const current = categories.find((category) => category.id === openId) ?? null;

  // Back gesture closes the section and returns to the tiles.
  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const id = (event.state as { menuSection?: string } | null)?.menuSection ?? null;
      setOpenId(id);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (openId) window.scrollTo({ top: 0 });
    else window.scrollTo({ top: tilesScroll.current });
  }, [openId]);

  function open(id: string) {
    if (!openId) tilesScroll.current = window.scrollY;
    if (openId) window.history.replaceState({ menuSection: id }, "");
    else window.history.pushState({ menuSection: id }, "");
    setOpenId(id);
  }

  function close() {
    if ((window.history.state as { menuSection?: string } | null)?.menuSection) window.history.back();
    else setOpenId(null);
  }

  if (current) {
    return (
      <>
        <SectionView category={current} categories={categories} onBack={close} onSwitch={open} />
        <RestaurantFooter menu={menu} lang={lang} />
      </>
    );
  }

  return (
    <>
      <CoverHeader height="min(var(--menu-hero-height), 340px)" />
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
        {categories.length === 0 && <EmptyMenu />}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {categories.map((category, index) => {
            const image = tileImage(category);
            return (
              <li key={category.id}>
                <button
                  type="button"
                  onClick={() => open(category.id)}
                  className="group relative block aspect-[4/5] w-full overflow-hidden text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--menu-accent)]"
                  style={{ borderRadius: "calc(var(--menu-radius-card) + 4px)", background: "var(--menu-primary)" }}
                >
                  {image ? (
                    <ProgressiveImage
                      src={image}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 240px, 50vw"
                      loading={index < 4 ? "eager" : "lazy"}
                      placeholderClassName="bg-[var(--menu-primary)]"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="absolute inset-0"
                      style={{ background: "linear-gradient(150deg, var(--menu-secondary), var(--menu-primary))" }}
                    />
                  )}
                  <span
                    aria-hidden
                    className="absolute inset-0"
                    style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.45) 60%, rgba(0,0,0,.85) 100%)" }}
                  />
                  <span className="absolute inset-x-0 bottom-0 p-3.5 text-white [text-shadow:0_1px_8px_rgba(0,0,0,.45)]">
                    <span className="block font-display text-[21px] font-semibold leading-[1.1]">{pick(category, "name", lang)}</span>
                    <span className="mt-1 block text-[13px] text-white/80">{countLabel(lang, category.items.length)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </main>
      <RestaurantFooter menu={menu} lang={lang} />
    </>
  );
}

function SectionView({
  category,
  categories,
  onBack,
  onSwitch,
}: {
  category: Category;
  categories: Category[];
  onBack: () => void;
  onSwitch: (id: string) => void;
}) {
  const { menu, lang } = useMenu();
  const image = tileImage(category);
  return (
    <>
      <div className="sticky top-0 z-20 border-b border-[var(--menu-border)] bg-[color-mix(in_oklab,var(--menu-background)_94%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold text-[var(--menu-accent)] focus-visible:outline-2 focus-visible:outline-[var(--menu-accent)]"
          >
            <ArrowLeft className="size-[18px] rtl:rotate-180" aria-hidden />
            {MENU_UI[lang].back}
          </button>
          <span className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold">{menu.businessName}</span>
          <SearchButton />
        </div>
        <div className="no-scrollbar mx-auto flex max-w-3xl gap-2 overflow-x-auto px-4 pb-3">
          {categories.map((entry) => {
            const on = entry.id === category.id;
            return (
              <button
                key={entry.id}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => onSwitch(entry.id)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--menu-accent)] ${
                  on
                    ? "border-[var(--menu-accent)] bg-[var(--menu-accent)] font-semibold text-[var(--menu-accent-text)]"
                    : "border-[var(--menu-border)] bg-[var(--menu-surface)] text-[var(--menu-text-muted)]"
                }`}
              >
                {pick(entry, "name", lang)}
              </button>
            );
          })}
        </div>
      </div>

      <header className="relative mx-auto max-w-3xl px-4 pt-5">
        {image && (
          <div className="relative mb-5 aspect-[21/9] w-full overflow-hidden" style={{ borderRadius: "var(--menu-radius-card)" }}>
            <ProgressiveImage src={image} alt="" fill sizes="(min-width: 768px) 736px, 100vw" loading="eager" className="object-cover" placeholderClassName="bg-[var(--menu-surface-alt)]" />
          </div>
        )}
        <h1 className="font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.02em] text-[var(--menu-primary)]">
          {pick(category, "name", lang)}
        </h1>
        <p className="mt-1 text-[14px] text-[var(--menu-text-muted)]">{countLabel(lang, category.items.length)}</p>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16 pt-2">
        <div className="divide-y divide-[var(--menu-border)]">
          {category.items.map((item, index) => (
            <ItemRow key={item.id} item={item} eager={index < 4} />
          ))}
        </div>
      </main>
    </>
  );
}
