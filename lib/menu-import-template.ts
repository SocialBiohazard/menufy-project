// Shared by the browser (template download, AI prompt) and tests. No Node imports.

/* ------------------------------------------------------------------ */
/* Template + AI prompt                                                */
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

export function aiPromptText(restaurantName: string) {
  return [
    `"${restaurantName}" restoranının menüsünü QR menü sistemine yüklemek için bir tablo hazırla.`,
    "",
    "Kurallar:",
    `- Sütunlar tam olarak şu sırada olsun: ${TEMPLATE_HEADERS.join(" | ")}`,
    "- Her ürün ayrı bir satır olsun. Kategori adını her satırda tekrar yaz.",
    "- Fiyat sadece sayı olsun (örnek: 250). Para birimi sembolü yazma.",
    "- Porsiyon isteğe bağlı: 250 g, 330 ml veya 1 L gibi yaz, bilinmiyorsa boş bırak.",
    "- Etiketler isteğe bağlı, virgülle ayır: yeni, öne çıkan, alkol, domuz, tükendi.",
    "- (EN) sütunlarına İngilizce çevirileri yaz.",
    "- Bilgi uydurma: menüde olmayan ürün, fiyat veya açıklama ekleme.",
    "- Sonucu indirilebilir bir .xlsx (Excel) dosyası olarak ver. Dosya oluşturamıyorsan noktalı virgülle ayrılmış CSV metni olarak ver.",
    "",
    "Menü bilgileri (fotoğraf, PDF veya metin):",
  ].join("\n");
}
