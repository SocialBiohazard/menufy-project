import type { MenuData } from "@/lib/menu";
import { LANGS, type Lang } from "@/lib/i18n";
import { resolveMenuLayout } from "@/lib/menu-layouts";
import { resolveTheme } from "@/lib/themes";
import { InciHeritageMenu } from "./InciHeritageMenu";
import { CategoriesLayout } from "./layouts/CategoriesLayout";
import { GridLayout } from "./layouts/GridLayout";
import { ListLayout } from "./layouts/ListLayout";
import { PrintedLayout } from "./layouts/PrintedLayout";

/**
 * Server entry for a diner page. Two independent choices decide the look:
 * the STYLE (menu.templateType: colours and typefaces, plus the restaurant's
 * own palette overrides) and the LAYOUT (menu.menuLayout: the page structure).
 * Both read the same menu data, so changing either never touches the content.
 */
export function MenuTemplate({ menu }: { menu: MenuData }) {
  const theme = resolveTheme(menu.templateType, menu);
  const enabled = (menu.enabledLangs as Lang[]).filter((l) => LANGS.includes(l));
  const enabledLangs: Lang[] = enabled.length ? enabled : ["tr"];
  const defaultLang = enabledLangs.includes(menu.defaultLang as Lang)
    ? (menu.defaultLang as Lang)
    : enabledLangs[0];

  // Older published snapshots predate menuLayout; they fall back to the style's default.
  const chosen = (menu as MenuData & { menuLayout?: string | null }).menuLayout ?? null;
  const layout = resolveMenuLayout(chosen, menu.templateType, theme.layout);
  const props = { menu, theme, enabledLangs, defaultLang };

  switch (layout) {
    case "inci":
      return <InciHeritageMenu {...props} />;
    case "grid":
      return <GridLayout {...props} />;
    case "printed":
      return <PrintedLayout {...props} />;
    case "categories":
      return <CategoriesLayout {...props} />;
    default:
      return <ListLayout {...props} />;
  }
}
