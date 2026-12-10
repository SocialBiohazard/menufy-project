import type { Lang } from "@/lib/i18n";

/** Diner-facing strings used by the menu layouts (search, sheet, tiles). */
type Key = "search" | "noResults" | "close" | "back" | "sections" | "items" | "tapForDetails";

export const MENU_UI: Record<Lang, Record<Key, string>> = {
  tr: {
    search: "Menüde ara",
    noResults: "Bu aramayla eşleşen ürün yok.",
    close: "Kapat",
    back: "Bölümler",
    sections: "Bölümler",
    items: "{n} ürün",
    tapForDetails: "Ayrıntılar için dokunun",
  },
  en: {
    search: "Search the menu",
    noResults: "Nothing on the menu matches that.",
    close: "Close",
    back: "Sections",
    sections: "Sections",
    items: "{n} items",
    tapForDetails: "Tap a dish for details",
  },
  ar: {
    search: "ابحث في القائمة",
    noResults: "لا يوجد في القائمة ما يطابق بحثك.",
    close: "إغلاق",
    back: "الأقسام",
    sections: "الأقسام",
    items: "{n} أصناف",
    tapForDetails: "اضغط على الطبق لمعرفة التفاصيل",
  },
  ru: {
    search: "Поиск по меню",
    noResults: "В меню нет ничего по этому запросу.",
    close: "Закрыть",
    back: "Разделы",
    sections: "Разделы",
    items: "Блюд: {n}",
    tapForDetails: "Нажмите на блюдо, чтобы узнать подробности",
  },
  de: {
    search: "Speisekarte durchsuchen",
    noResults: "Nichts auf der Karte passt zu dieser Suche.",
    close: "Schließen",
    back: "Bereiche",
    sections: "Bereiche",
    items: "{n} Gerichte",
    tapForDetails: "Für Details auf ein Gericht tippen",
  },
  fr: {
    search: "Rechercher dans le menu",
    noResults: "Aucun plat ne correspond à cette recherche.",
    close: "Fermer",
    back: "Rubriques",
    sections: "Rubriques",
    items: "{n} plats",
    tapForDetails: "Touchez un plat pour les détails",
  },
  es: {
    search: "Buscar en la carta",
    noResults: "Nada en la carta coincide con la búsqueda.",
    close: "Cerrar",
    back: "Secciones",
    sections: "Secciones",
    items: "{n} platos",
    tapForDetails: "Toca un plato para ver los detalles",
  },
  it: {
    search: "Cerca nel menù",
    noResults: "Nessun piatto corrisponde alla ricerca.",
    close: "Chiudi",
    back: "Sezioni",
    sections: "Sezioni",
    items: "{n} piatti",
    tapForDetails: "Tocca un piatto per i dettagli",
  },
  pl: {
    search: "Szukaj w menu",
    noResults: "Nic w menu nie pasuje do wyszukiwania.",
    close: "Zamknij",
    back: "Działy",
    sections: "Działy",
    items: "Pozycje: {n}",
    tapForDetails: "Dotknij dania, aby zobaczyć szczegóły",
  },
  zh: {
    search: "搜索菜单",
    noResults: "菜单中没有匹配的菜品。",
    close: "关闭",
    back: "分类",
    sections: "分类",
    items: "{n} 道",
    tapForDetails: "点击菜品查看详情",
  },
};

export function countLabel(lang: Lang, n: number) {
  return MENU_UI[lang].items.replace("{n}", n.toLocaleString(lang === "ar" ? "ar" : lang));
}

/** Case- and accent-insensitive, Turkish-aware search key. */
export function searchKey(value: string | null | undefined) {
  return (value ?? "")
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}
