// Shared by the browser (template download, AI prompt) and tests. No Node imports.

/* ------------------------------------------------------------------ */
/* Import template                                                */
/* ------------------------------------------------------------------ */

export const TEMPLATE_HEADERS = [
  "Kategori",
  "Kategori (EN)",
  "Ürün",
  "Ürün (EN)",
  "Açıklama",
  "Açıklama (EN)",
  "Fiyat",
  "Porsiyon",
  "Etiketler",
];

export const TEMPLATE_EXAMPLE_ROWS = [
  ["Kahvaltı", "Breakfast", "Serpme Kahvaltı", "Turkish Breakfast Spread", "İki kişilik, sınırsız çay ile", "For two, with unlimited tea", "850", "", "öne çıkan"],
  ["Kahvaltı", "Breakfast", "Menemen", "Menemen", "Domates, biber ve yumurta", "Tomato, pepper and eggs", "220", "300 g", ""],
  ["Ana Yemekler", "Main Courses", "Adana Kebap", "Adana Kebab", "Közlenmiş biber ve domates ile", "With roasted pepper and tomato", "480", "250 g", "yeni"],
  ["İçecekler", "Drinks", "Ayran", "Ayran", "", "", "60", "300 ml", ""],
];

function csvCell(value: string) {
  return /[";\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/** Semicolon-separated with a BOM, so Turkish Excel opens it with correct columns and characters. */
export function templateCsv() {
  return `﻿${[TEMPLATE_HEADERS, ...TEMPLATE_EXAMPLE_ROWS]
    .map((row) => row.map(csvCell).join(";"))
    .join("\r\n")}\r\n`;
}
