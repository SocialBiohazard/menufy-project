import { inflateRawSync } from "node:zlib";

/**
 * Bulk menu import: turns a spreadsheet (CSV/TSV text or an .xlsx workbook)
 * into categories and items. Pure parsing only; writing happens in
 * lib/actions/menu-import.ts.
 *
 * Headers are matched loosely in Turkish or English ("Kategori", "Category",
 * "Ürün (EN)", "name_en", ...) so files produced by Excel, Google Sheets or an
 * AI assistant import without manual clean-up.
 */

export const IMPORT_LANGS = ["en", "ar", "ru", "de", "fr", "es", "it", "pl", "zh"] as const;
export type ImportLang = (typeof IMPORT_LANGS)[number];

type Field = "category" | "name" | "description" | "price" | "portion" | "tags";

export type ImportedItem = {
  row: number;
  name: string;
  names: Partial<Record<ImportLang, string>>;
  description: string;
  descriptions: Partial<Record<ImportLang, string>>;
  price: number;
  portionAmount: number | null;
  portionUnit: "G" | "ML" | "L" | null;
  isNew: boolean;
  isFeatured: boolean;
  isAvailable: boolean;
  hasAlcohol: boolean;
  hasPork: boolean;
};

export type ImportedCategory = {
  name: string;
  names: Partial<Record<ImportLang, string>>;
  items: ImportedItem[];
};

export type ImportIssue = { row: number; message: string };

export type ParsedMenu = {
  categories: ImportedCategory[];
  itemCount: number;
  issues: ImportIssue[];
  languages: ImportLang[];
};

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 2000;

/* ------------------------------------------------------------------ */
/* Header matching                                                     */
/* ------------------------------------------------------------------ */

const FIELD_ALIASES: Record<Field, string[]> = {
  category: ["kategori", "category", "kategoriadi", "categoryname", "bolum", "section"],
  name: ["urun", "urunadi", "item", "itemname", "name", "ad", "isim", "yemek", "dish", "product"],
  description: ["aciklama", "description", "desc", "icerik", "detay"],
  price: ["fiyat", "price", "tutar", "ucret", "fiyattl", "pricetry"],
  portion: ["porsiyon", "portion", "gramaj", "miktar", "size", "hacim"],
  tags: ["etiket", "etiketler", "tags", "tag", "ozellik", "ozellikler", "labels"],
};

function normalizeHeader(value: string) {
  return value
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

type Column = { index: number; field: Field; lang: ImportLang | null };

function matchHeader(raw: string, index: number): Column | null {
  const key = normalizeHeader(raw);
  if (!key) return null;
  for (const [field, aliases] of Object.entries(FIELD_ALIASES) as Array<[Field, string[]]>) {
    if (aliases.includes(key)) return { index, field, lang: null };
    for (const lang of IMPORT_LANGS) {
      for (const alias of aliases) {
        if (key === `${alias}${lang}` || key === `${lang}${alias}`) {
          return { index, field, lang };
        }
      }
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Value parsing                                                       */
/* ------------------------------------------------------------------ */

export function parsePrice(raw: string): number | null {
  let value = raw.trim().replace(/[₺$€£\s]|tl|try/gi, "");
  if (!value) return null;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(value)) {
    value = value.replaceAll(".", "").replace(",", ".");
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(value)) {
    value = value.replaceAll(",", "");
  } else {
    value = value.replace(",", ".");
  }
  if (!/^\d+(\.\d+)?$/.test(value)) return null;
  return Math.round(Number(value));
}

export function parsePortion(
  raw: string,
): { amount: number; unit: "G" | "ML" | "L" } | null | "invalid" {
  const value = raw.trim().toLocaleLowerCase("tr").replace(",", ".");
  if (!value) return null;
  const match = value.match(/^(\d+(?:\.\d+)?)\s*(g|gr|gram|grams|ml|cl|l|lt|litre|liter)\.?$/);
  if (!match) return "invalid";
  const amount = Number(match[1]);
  const unit = match[2];
  if (unit === "cl") return { amount: amount * 10, unit: "ML" };
  if (["ml"].includes(unit)) return { amount, unit: "ML" };
  if (["l", "lt", "litre", "liter"].includes(unit)) return { amount, unit: "L" };
  return { amount, unit: "G" };
}

function parseTags(raw: string) {
  const words = raw.split(/[,;|/]+/).map(normalizeHeader).filter(Boolean);
  const has = (...options: string[]) => words.some((word) => options.includes(word));
  return {
    isNew: has("yeni", "new"),
    isFeatured: has("onecikan", "featured", "populer", "popular", "sefinsecimi", "chefschoice", "oneri"),
    isAvailable: !has("tukendi", "soldout", "yok", "unavailable", "pasif"),
    hasAlcohol: has("alkol", "alkollu", "alcohol", "alcoholic"),
    hasPork: has("domuz", "domuzeti", "pork"),
  };
}

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

function detectDelimiter(text: string) {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const counts = { ";": 0, ",": 0, "\t": 0 } as Record<string, number>;
  let quoted = false;
  for (const char of firstLine) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && char in counts) counts[char] += 1;
  }
  const [best, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return count > 0 ? best : ",";
}

export function parseDelimited(text: string): string[][] {
  const source = text.replace(/^﻿/, "");
  const delimiter = detectDelimiter(source);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
    } else if (char === '"' && cell.trim() === "") {
      quoted = true;
      cell = "";
    } else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/* XLSX (zip + SpreadsheetML), first worksheet only                    */
/* ------------------------------------------------------------------ */

function readZipEntries(buffer: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65_557); i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Not a valid .xlsx file");

  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString("utf8", offset + 46, offset + 46 + nameLength);
    offset += 46 + nameLength + extraLength + commentLength;

    if (!/^xl\/(sharedStrings\.xml|workbook\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(name)) {
      continue;
    }
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + localNameLength + localExtraLength;
    const data = buffer.subarray(start, start + compressedSize);
    if (method === 0) entries.set(name, Buffer.from(data));
    else if (method === 8) entries.set(name, inflateRawSync(data, { maxOutputLength: 32 * 1024 * 1024 }));
  }
  return entries;
}

function decodeXml(value: string) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

function textOf(xml: string) {
  return [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
    .map((match) => decodeXml(match[1]))
    .join("");
}

function columnIndex(reference: string) {
  const letters = reference.replace(/\d+/g, "").toUpperCase();
  let index = 0;
  for (const letter of letters) index = index * 26 + (letter.charCodeAt(0) - 64);
  return index - 1;
}

export function parseXlsx(buffer: Buffer): string[][] {
  const entries = readZipEntries(buffer);
  const shared = [
    ...(entries.get("xl/sharedStrings.xml")?.toString("utf8") ?? "").matchAll(
      /<si>([\s\S]*?)<\/si>/g,
    ),
  ].map((match) => textOf(match[1]));

  let sheetPath = "xl/worksheets/sheet1.xml";
  const workbook = entries.get("xl/workbook.xml")?.toString("utf8");
  const rels = entries.get("xl/_rels/workbook.xml.rels")?.toString("utf8");
  const firstSheetRel = workbook?.match(/<sheet\b[^>]*\br:id="([^"]+)"/)?.[1];
  if (firstSheetRel && rels) {
    const target = rels.match(
      new RegExp(`<Relationship\\b[^>]*Id="${firstSheetRel}"[^>]*Target="([^"]+)"`),
    )?.[1] ?? rels.match(
      new RegExp(`<Relationship\\b[^>]*Target="([^"]+)"[^>]*Id="${firstSheetRel}"`),
    )?.[1];
    if (target) sheetPath = `xl/${target.replace(/^\/?xl\//, "").replace(/^\//, "")}`;
  }
  const sheet =
    entries.get(sheetPath)?.toString("utf8") ??
    [...entries.entries()].find(([name]) => name.startsWith("xl/worksheets/"))?.[1].toString("utf8");
  if (!sheet) throw new Error("The workbook has no worksheet");

  const rows: string[][] = [];
  for (const rowMatch of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row: string[] = [];
    for (const cell of rowMatch[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attributes = cell[1];
      const body = cell[2] ?? "";
      const reference = attributes.match(/\br="([A-Z]+\d+)"/)?.[1];
      const type = attributes.match(/\bt="([^"]+)"/)?.[1];
      const index = reference ? columnIndex(reference) : row.length;
      const raw = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      let value = "";
      if (type === "s" && raw != null) value = shared[Number(raw)] ?? "";
      else if (type === "inlineStr") value = textOf(body);
      else if (raw != null) value = decodeXml(raw);
      while (row.length < index) row.push("");
      row[index] = value;
    }
    rows.push(row);
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/* Rows -> menu                                                        */
/* ------------------------------------------------------------------ */

export function rowsToMenu(rows: string[][]): ParsedMenu {
  const issues: ImportIssue[] = [];
  const headerIndex = rows.findIndex((row) =>
    row.some((cell) => matchHeader(cell, 0)?.field === "name"),
  );
  if (headerIndex < 0) {
    return {
      categories: [],
      itemCount: 0,
      issues: [{ row: 1, message: "No header row found. The first row needs columns like Kategori, Ürün, Fiyat" }],
      languages: [],
    };
  }

  const columns = rows[headerIndex]
    .map((cell, index) => matchHeader(cell, index))
    .filter((column): column is Column => column !== null);
  const base = (field: Field) => columns.find((c) => c.field === field && c.lang === null);
  const translated = (field: Field) => columns.filter((c) => c.field === field && c.lang !== null);

  if (!base("price")) {
    issues.push({ row: headerIndex + 1, message: "No price column found (Fiyat / Price)" });
  }

  const languages = [...new Set(columns.map((c) => c.lang).filter(Boolean))] as ImportLang[];
  const categories = new Map<string, ImportedCategory>();
  let currentCategory = "";
  let itemCount = 0;

  const dataRows = rows.slice(headerIndex + 1, headerIndex + 1 + MAX_IMPORT_ROWS);
  if (rows.length - headerIndex - 1 > MAX_IMPORT_ROWS) {
    issues.push({ row: headerIndex + 1 + MAX_IMPORT_ROWS, message: `Only the first ${MAX_IMPORT_ROWS} rows are imported` });
  }

  dataRows.forEach((row, offset) => {
    const rowNumber = headerIndex + offset + 2;
    const get = (column?: Column) => (column ? (row[column.index] ?? "").trim() : "");
    if (row.every((cell) => !cell?.trim())) return;

    const categoryName = get(base("category")) || currentCategory;
    const name = get(base("name"));
    if (!name) {
      // A row with only a category name starts a new section.
      if (get(base("category"))) currentCategory = get(base("category"));
      return;
    }
    currentCategory = categoryName;
    if (!categoryName) {
      issues.push({ row: rowNumber, message: `"${name}" has no category` });
      return;
    }

    const priceRaw = get(base("price"));
    const price = parsePrice(priceRaw);
    if (price === null) {
      issues.push({ row: rowNumber, message: `"${name}" has an invalid price: "${priceRaw}"` });
      return;
    }

    const portion = parsePortion(get(base("portion")));
    if (portion === "invalid") {
      issues.push({ row: rowNumber, message: `"${name}" portion was ignored (use e.g. 250 g, 330 ml, 1 L)` });
    }

    const key = categoryName.toLocaleLowerCase("tr");
    let category = categories.get(key);
    if (!category) {
      category = { name: categoryName, names: {}, items: [] };
      categories.set(key, category);
    }
    for (const column of translated("category")) {
      const value = get(column);
      if (value && column.lang && !category.names[column.lang]) category.names[column.lang] = value;
    }

    const names: ImportedItem["names"] = {};
    for (const column of translated("name")) {
      const value = get(column);
      if (value && column.lang) names[column.lang] = value;
    }
    const descriptions: ImportedItem["descriptions"] = {};
    for (const column of translated("description")) {
      const value = get(column);
      if (value && column.lang) descriptions[column.lang] = value;
    }

    category.items.push({
      row: rowNumber,
      name,
      names,
      description: get(base("description")),
      descriptions,
      price,
      portionAmount: portion && portion !== "invalid" ? portion.amount : null,
      portionUnit: portion && portion !== "invalid" ? portion.unit : null,
      ...parseTags(get(base("tags"))),
    });
    itemCount += 1;
  });

  return { categories: [...categories.values()], itemCount, issues, languages };
}

export function parseMenuFile(fileName: string, bytes: Buffer): ParsedMenu {
  const isZip = bytes.length > 4 && bytes.readUInt32LE(0) === 0x04034b50;
  if (/\.xlsx$/i.test(fileName) || isZip) return rowsToMenu(parseXlsx(bytes));
  if (/\.xls$/i.test(fileName)) {
    throw new Error("Old .xls files are not supported. Save as .xlsx or .csv");
  }
  return rowsToMenu(parseDelimited(bytes.toString("utf8")));
}
