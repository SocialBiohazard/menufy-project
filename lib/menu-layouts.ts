/**
 * Menu page structures. A restaurant picks a LAYOUT (how the page is built:
 * photo grid, printed card, category tiles...) and, separately, a STYLE
 * (colours and typefaces, lib/themes.ts). Both only change presentation:
 * categories, items, photos and translations are untouched, so switching
 * either one never means rebuilding the menu.
 *
 * Pure data so it can be imported by server code, the admin picker and tests.
 */

export const MENU_LAYOUT_IDS = ["list", "grid", "printed", "categories", "inci"] as const;
export type MenuLayoutId = (typeof MENU_LAYOUT_IDS)[number];

export interface MenuLayoutInfo {
  id: MenuLayoutId;
  /** Shown in the dashboard picker (passed through the panel's t()). */
  label: string;
  blurb: string;
  bestFor: string;
  /** Works well without dish photos. */
  photoOptional: boolean;
  /** Only offered with these styles (undefined = every style). */
  styles?: string[];
}

export const MENU_LAYOUTS: Record<MenuLayoutId, MenuLayoutInfo> = {
  list: {
    id: "list",
    label: "Card list",
    blurb: "One dish per row with a small photo beside the name and price.",
    bestFor: "Most restaurants. Works with or without photos.",
    photoOptional: true,
  },
  grid: {
    id: "grid",
    label: "Photo grid",
    blurb: "Big dish photos two per row, with a strip of featured dishes on top.",
    bestFor: "Burger places, cafés, desserts: anywhere the food sells on looks.",
    photoOptional: false,
  },
  printed: {
    id: "printed",
    label: "Printed menu",
    blurb: "A classic menu card: names and prices joined by dotted lines, no photos needed.",
    bestFor: "Meyhanes, fine dining, bars, and menus without photos.",
    photoOptional: true,
  },
  categories: {
    id: "categories",
    label: "Category tiles",
    blurb: "Opens on large category tiles; guests tap one to see its dishes.",
    bestFor: "Long menus with many sections, like cafés with food and drinks.",
    photoOptional: true,
  },
  inci: {
    id: "inci",
    label: "İnci heritage",
    blurb: "The custom İnci design with category-first navigation.",
    bestFor: "İnci only.",
    photoOptional: true,
    styles: ["inci-heritage"],
  },
};

export function isMenuLayoutId(value: unknown): value is MenuLayoutId {
  return typeof value === "string" && (MENU_LAYOUT_IDS as readonly string[]).includes(value);
}

/** Layouts that may be picked together with a given style. */
export function layoutsForStyle(styleId: string): MenuLayoutInfo[] {
  return MENU_LAYOUT_IDS.map((id) => MENU_LAYOUTS[id]).filter(
    (layout) => !layout.styles || layout.styles.includes(styleId),
  );
}

/**
 * The layout a menu actually renders with: the restaurant's own choice when it
 * is valid for its style, otherwise the style's default, otherwise "list".
 */
export function resolveMenuLayout(
  chosen: string | null | undefined,
  styleId: string,
  styleDefault: MenuLayoutId | undefined,
): MenuLayoutId {
  const allowed = (id: MenuLayoutId | undefined) =>
    !!id && (!MENU_LAYOUTS[id].styles || MENU_LAYOUTS[id].styles!.includes(styleId));
  if (isMenuLayoutId(chosen) && allowed(chosen)) return chosen;
  if (allowed(styleDefault)) return styleDefault!;
  return "list";
}
